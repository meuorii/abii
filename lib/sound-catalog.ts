export type SoundKind = "correct" | "wrong" | "complete";
type Tone = readonly [time: number, frequency: number, duration: number, gain: number, wave?: OscillatorType];
type SoundOption = { id: string; label: string; description: string; tones?: readonly Tone[] };
const silent = { id: "silent", label: "Silent", description: "No sound for this event." } as const;

export const ABII_SOUNDS = {
  correct: [
    { id: "classic", label: "Classic Abii", description: "Original ascending bubble chime." },
    { id: "soft-pop", label: "Soft Pop", description: "A light, rounded confirmation.", tones: [[0, 660, .14, .09], [.038, 880, .11, .035]] },
    { id: "bright-chime", label: "Bright Chime", description: "Clear ascending bell tones.", tones: [[0, 587.33, .18, .07], [.095, 783.99, .19, .07], [.18, 987.77, .17, .055]] },
    { id: "gentle-sparkle", label: "Gentle Sparkle", description: "Delicate, shimmering tones.", tones: [[0, 659.25, .23, .056], [.095, 987.77, .22, .044], [.22, 1318.51, .23, .032], [.255, 1975.53, .15, .013]] },
    silent,
  ],
  wrong: [
    { id: "classic", label: "Classic Abii", description: "Original warm descending pair." },
    { id: "soft-drop", label: "Soft Drop", description: "A gentle falling tone.", tones: [[0, 440, .16, .066], [.08, 349.23, .17, .052]] },
    { id: "muted-tap", label: "Muted Tap", description: "A short, understated tap.", tones: [[0, 293.66, .14, .069, "triangle"], [.015, 440, .09, .02]] },
    { id: "gentle-echo", label: "Gentle Echo", description: "A quiet, descending two-tone response.", tones: [[0, 493.88, .22, .062], [.19, 392, .25, .039]] },
    silent,
  ],
  complete: [
    { id: "classic", label: "Classic Abii", description: "Original celebratory flourish." },
    { id: "victory-chime", label: "Victory Chime", description: "An uplifting celebratory cue.", tones: [[0, 523.25, .21, .078], [.15, 659.25, .22, .076], [.30, 783.99, .23, .072], [.47, 1046.50, .37, .065], [.47, 659.25, .27, .025]] },
    { id: "sweet-finish", label: "Sweet Finish", description: "Warm, resolving tones.", tones: [[0, 440, .28, .069], [.18, 523.25, .3, .067], [.37, 659.25, .35, .055], [.56, 523.25, .37, .058], [.56, 349.23, .37, .042]] },
    { id: "little-celebration", label: "Little Celebration", description: "A playful sequence of soft tones.", tones: [[0, 587.33, .2, .075], [.14, 739.99, .19, .064], [.27, 880, .22, .067], [.42, 739.99, .19, .061], [.57, 987.77, .24, .055], [.78, 1174.66, .35, .05], [.78, 587.33, .35, .037]] },
    silent,
  ],
} as const satisfies Record<SoundKind, readonly SoundOption[]>;

export function getAbiiSoundOption(kind: SoundKind, id: string | null): SoundOption {
  const options: readonly SoundOption[] = ABII_SOUNDS[kind];
  return options.find((option) => option.id === id) ?? options[0];
}
