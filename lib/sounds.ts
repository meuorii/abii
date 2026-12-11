import { canPlayAbiiSound, resolveAbiiSoundVolume, resumeAbiiAudioContext } from "@/lib/sounds-core.mjs";
import { getAbiiSoundOption, type SoundKind } from "./sound-catalog";

const SOUND_KEY = "abii-sounds-enabled";
const VOLUME_KEY = "abii-sounds-volume";
const DEFAULT_VOLUME = 42;
const MIN_GAIN = 0.0001;

type AudioContextWithWebkit = typeof window & { webkitAudioContext?: typeof AudioContext };
type Voice = { oscillator: OscillatorNode; gain: GainNode; nodes: AudioNode[] };
export type AbiiPlaybackState = "starting" | "playing" | "ended" | "canceled" | "muted" | "unavailable" | "failed";
type PlaybackOptions = { owner?: symbol; variant?: string; onState?: (state: AbiiPlaybackState) => void };
type Playback = { owner?: symbol; onState?: PlaybackOptions["onState"]; remaining: number };

let context: AudioContext | null = null;
let master: GainNode | null = null;
let voices: Voice[] = [];
let playbackToken = 0;
let enabledOverride: boolean | null = null;
let volumeOverride: number | null = null;
let playback: Playback | undefined;
const selections: Partial<Record<SoundKind, string>> = {};
const storageFailures = new Set<string>();

function audioDebug(message: string, details?: unknown) {
  if (process.env.NODE_ENV === "development") console.debug(`[Abii audio] ${message}`, details);
}

function audioFailure(message: string, error: unknown) {
  if (process.env.NODE_ENV === "development") console.warn(`[Abii audio] ${message}`, error);
}

function readStorage(key: string): string | null {
  try { return window.localStorage.getItem(key); }
  catch { storageFailures.add(key); return null; }
}

function writeStorage(key: string, value: string) {
  try { window.localStorage.setItem(key, value); storageFailures.delete(key); }
  catch { storageFailures.add(key); }
}

function soundSelection(kind: SoundKind) {
  return getAbiiSoundOption(kind, selections[kind] ?? readStorage("abii-sounds-" + kind)).id;
}

export function getAbiiSoundPreferences() {
  const enabled = isAbiiSoundEnabled();
  const volume = getAbiiSoundVolume();
  const choices = { correct: soundSelection("correct"), wrong: soundSelection("wrong"), complete: soundSelection("complete") };
  return { enabled, volume, choices, persisted: storageFailures.size === 0 };
}

export function setAbiiSoundSelection(kind: SoundKind, variant: string) {
  const choice = getAbiiSoundOption(kind, variant).id;
  selections[kind] = choice;
  writeStorage("abii-sounds-" + kind, choice);
}

export function resetAbiiSoundPreferences() {
  setAbiiSoundEnabled(true);
  setAbiiSoundVolume(DEFAULT_VOLUME);
  for (const kind of ["correct", "wrong", "complete"] as const) setAbiiSoundSelection(kind, "classic");
}

export function isAbiiSoundEnabled(): boolean {
  if (enabledOverride !== null) return enabledOverride;
  return readStorage(SOUND_KEY) !== "false";
}

export function getAbiiSoundVolume(): number {
  if (volumeOverride !== null) return volumeOverride;
  return resolveAbiiSoundVolume(readStorage(VOLUME_KEY), DEFAULT_VOLUME);
}

export function setAbiiSoundEnabled(enabled: boolean): void {
  enabledOverride = enabled;
  writeStorage(SOUND_KEY, String(enabled));
  if (!enabled) stopAbiiSound();
}

export function setAbiiSoundVolume(volume: number): void {
  const normalized = Math.round(Math.max(0, Math.min(100, volume)));
  volumeOverride = normalized;
  writeStorage(VOLUME_KEY, String(normalized));
  if (normalized === 0) stopAbiiSound();
  if (context && master) {
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(normalized / 100, now, 0.025);
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (context && context.state !== "closed") return context;
  const AudioContextConstructor = window.AudioContext || (window as AudioContextWithWebkit).webkitAudioContext;
  if (!AudioContextConstructor) {
    audioDebug("Web Audio is unavailable");
    return null;
  }

  try {
    context = new AudioContextConstructor();
    master = context.createGain();
    master.gain.value = getAbiiSoundVolume() / 100;
    master.connect(context.destination);
    document.addEventListener("visibilitychange", onVisibilityChange);
    audioDebug("Context initialized", { state: context.state, masterGain: master.gain.value });
    return context;
  } catch (error) {
    audioFailure("Context initialization failed", error);
    context = null;
    master = null;
    return null;
  }
}

function onVisibilityChange() {
  if (document.visibilityState === "hidden") stopAbiiSound();
}

/** Call directly from a user gesture before starting asynchronous work. */
export function unlockAbiiAudio(): void {
  if (!canPlayAbiiSound(isAbiiSoundEnabled(), getAbiiSoundVolume())) return;
  const audio = getAudioContext();
  if (!audio || audio.state !== "suspended") return;
  try {
    void resumeAbiiAudioContext(audio)
      .then(() => audioDebug("Gesture resume finished", { state: audio.state }))
      .catch((error) => audioFailure("Gesture resume failed", error));
  } catch (error) { audioFailure("Gesture resume failed", error); }
}

function endPlayback(state: AbiiPlaybackState) {
  const current = playback;
  playback = undefined;
  current?.onState?.(state);
}

export function stopAbiiSound(owner?: symbol): void {
  if (owner !== undefined && playback?.owner !== owner) return;
  playbackToken += 1;
  endPlayback("canceled");
  audioDebug("Playback canceled", { token: playbackToken, voices: voices.length });
  const audio = context;
  if (!audio) return;
  const now = audio.currentTime;
  for (const voice of voices) {
    try {
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(MIN_GAIN, now, 0.018);
      voice.oscillator.stop(now + 0.075);
    } catch { /* voice already ended */ }
  }
}

function addTone(
  audio: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  amplitude: number,
  wave: OscillatorType,
  filterFrequency?: number,
  detune = 0,
) {
  if (!master) return;
  const oscillator = audio.createOscillator();
  const envelope = audio.createGain();
  const nodes: AudioNode[] = [oscillator, envelope];
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (detune) oscillator.detune.setValueAtTime(detune, start);
  oscillator.connect(envelope);

  let output: AudioNode = envelope;
  if (filterFrequency) {
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterFrequency, start);
    filter.Q.value = 0.55;
    envelope.connect(filter);
    output = filter;
    nodes.push(filter);
  }
  output.connect(master);
  const attack = Math.min(0.026, duration * 0.2);
  envelope.gain.setValueAtTime(MIN_GAIN, start);
  envelope.gain.exponentialRampToValueAtTime(Math.max(amplitude, MIN_GAIN * 2), start + attack);
  envelope.gain.setTargetAtTime(MIN_GAIN, start + attack, Math.max(0.035, (duration - attack) / 3.5));

  const voice: Voice = { oscillator, gain: envelope, nodes };
  const current = playback;
  if (current) current.remaining += 1;
  voices.push(voice);
  oscillator.onended = () => {
    for (const node of nodes) {
      try { node.disconnect(); } catch { /* already disconnected */ }
    }
    voices = voices.filter((active) => active !== voice);
    if (current && playback === current && --current.remaining === 0) endPlayback("ended");
  };
  oscillator.start(start);
  oscillator.stop(start + duration + 0.055);
}

function scheduleSound(audio: AudioContext, kind: SoundKind, start: number) {
  if (kind === "correct") {
    // A plucky, pentatonic bubble pop with a light octave shimmer.
    const notes = [
      { at: 0, f: 659.25, d: 0.16 },
      { at: 0.125, f: 783.99, d: 0.18 },
      { at: 0.255, f: 987.77, d: 0.25 },
    ];
    for (const note of notes) {
      addTone(audio, note.f, start + note.at, note.d, 0.115, "sine");
      addTone(audio, note.f * 2, start + note.at + 0.006, note.d * 0.58, 0.018, "sine");
      addTone(audio, note.f, start + note.at, note.d * 0.72, 0.023, "triangle", 2400, -3);
    }
    return;
  }

  if (kind === "wrong") {
    // A warm descending pair, softened by a low-pass filter.
    addTone(audio, 392, start, 0.24, 0.09, "sine", 1250);
    addTone(audio, 392, start, 0.19, 0.026, "triangle", 1250, -4);
    addTone(audio, 329.63, start + 0.19, 0.3, 0.095, "sine", 1150);
    addTone(audio, 329.63, start + 0.19, 0.24, 0.025, "triangle", 1150, 5);
    return;
  }

  // A short original C major pentatonic flourish, resolved in a soft final chord.
  const melody = [523.25, 659.25, 783.99, 659.25, 880];
  melody.forEach((frequency, index) => {
    const at = index * 0.145;
    addTone(audio, frequency, start + at, 0.26, 0.075, "sine");
    addTone(audio, frequency * 2, start + at + 0.008, 0.16, 0.014, "sine");
    addTone(audio, frequency, start + at, 0.2, 0.018, "triangle", 2600, index % 2 ? 3 : -3);
  });
  const chordAt = start + 0.79;
  [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
    const amplitude = index === 3 ? 0.026 : 0.038;
    addTone(audio, frequency, chordAt, 0.48, amplitude, "sine");
    addTone(audio, frequency * 2, chordAt + 0.012, 0.32, 0.008, "sine");
  });
}

/** Plays one synthesized, optional quiz sound using the shared browser audio context. */
export function playAbiiSound(kind: SoundKind, options: PlaybackOptions = {}): void {
  if (typeof window === "undefined") return;
  const enabled = isAbiiSoundEnabled();
  const volume = getAbiiSoundVolume();
  const sound = getAbiiSoundOption(kind, options.variant ?? soundSelection(kind));
  audioDebug("Playback requested", { kind, enabled, volume, visibility: document.visibilityState });
  if (document.visibilityState === "hidden" || !canPlayAbiiSound(enabled, volume) || sound.id === "silent") {
    audioDebug("Playback skipped by preference or visibility", { kind });
    options.onState?.("muted");
    return;
  }

  const audio = getAudioContext();
  if (!audio || !master) { options.onState?.("unavailable"); return; }
  const replacingPreview = options.owner !== undefined || playback?.owner !== undefined;
  const token = ++playbackToken;
  endPlayback("canceled");
  const previousEnd = stopCurrentVoicesForReplacement();
  const current = { owner: options.owner, onState: options.onState, remaining: 0 };
  playback = current;
  const fail = (error?: unknown) => {
    if (playback !== current) return;
    if (error) audioFailure("Sound playback failed", error);
    endPlayback("failed");
    stopAbiiSound();
  };
  const play = () => {
    if (token !== playbackToken) {
      audioDebug("Pending playback canceled", { kind, token, latestToken: playbackToken });
      return;
    }
    if (document.visibilityState === "hidden") {
      stopAbiiSound();
      return;
    }
    if (!canPlayAbiiSound(isAbiiSoundEnabled(), getAbiiSoundVolume())) {
      audioDebug("Pending playback muted", { kind });
      endPlayback("muted");
      return;
    }
    if (audio.state !== "running") {
      audioDebug("Context is not running; playback skipped", { kind, state: audio.state });
      fail();
      return;
    }
    try {
      const now = audio.currentTime;
      master?.gain.setTargetAtTime(getAbiiSoundVolume() / 100, now, 0.02);
      const start = Math.max(now + 0.015, replacingPreview ? previousEnd : 0);
      if (sound.tones) {
        for (const [at, frequency, duration, gain, wave = "sine"] of sound.tones) {
          addTone(audio, frequency, start + at, duration, gain, wave, 2600);
        }
      } else scheduleSound(audio, kind, start);
      if (current.remaining) current.onState?.("playing");
      else fail();
    } catch (error) {
      fail(error);
    }
  };
  if (audio.state === "suspended") {
    current.onState?.("starting");
    try {
      void resumeAbiiAudioContext(audio).then(() => {
        audioDebug("Preview resume finished", { kind, state: audio.state });
        play();
      }).catch(fail);
    } catch (error) { fail(error); }
  } else {
    play();
  }
}

function stopCurrentVoicesForReplacement() {
  const audio = context;
  if (!audio || !voices.length) return 0;
  const now = audio.currentTime;
  for (const voice of voices) {
    try {
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(MIN_GAIN, now, 0.014);
      voice.oscillator.stop(now + 0.055);
    } catch { /* voice already ended */ }
  }
  return now + 0.055;
}
