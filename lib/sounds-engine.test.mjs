import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import * as core from "./sounds-core.mjs";

// Exercise the actual engine without a device. Record the Web Audio graph so a
// disconnected oscillator cannot pass merely because its scheduling succeeded.
const source = ts.transpileModule(readFileSync(new URL("./sounds.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const catalog = {};
runInNewContext(ts.transpileModule(readFileSync(new URL("./sound-catalog.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, { exports: catalog });

function harness({ state = "running", blocked = false, storageBlocked = false } = {}) {
  const contexts = [];
  const listeners = {};
  const storage = new Map([["abii-sounds-volume", "70"]]);
  function param() {
    return {
      value: 0, events: [],
      setValueAtTime(value, time) { this.value = value; this.events.push([value, time]); },
      exponentialRampToValueAtTime(value, time) { this.events.push([value, time]); },
      setTargetAtTime(value, time) { this.events.push([value, time]); },
      cancelScheduledValues() {},
    };
  }
  function node(kind) {
    return { kind, outputs: [], connect(target) { this.outputs.push(target); }, disconnect() { this.outputs = []; } };
  }
  class AudioContext {
    constructor() {
      this.state = state;
      this.currentTime = 1;
      this.destination = node("destination");
      this.oscillators = [];
      this.gains = [];
      this.resumeCalls = 0;
      contexts.push(this);
    }
    resume() {
      this.resumeCalls += 1;
      if (blocked) return Promise.reject(new Error("Audio permission denied"));
      this.state = "running";
      return Promise.resolve();
    }
    createGain() { const gain = { ...node("gain"), gain: param() }; this.gains.push(gain); return gain; }
    createBiquadFilter() { return { ...node("filter"), frequency: param(), Q: param() }; }
    createOscillator() {
      const oscillator = { ...node("oscillator"), frequency: param(), detune: param(),
        start(time) { this.startTime = time; }, stop(time) { this.stopTime = time; } };
      this.oscillators.push(oscillator);
      return oscillator;
    }
  }
  const document = { visibilityState: "visible", addEventListener(name, callback) { listeners[name] = callback; } };
  const exports = {};
  runInNewContext(source, {
    exports, require: (path) => path === "./sound-catalog" ? catalog : core, process: { env: { NODE_ENV: "production" } }, console,
    window: { AudioContext, localStorage: {
      getItem(key) { if (storageBlocked) throw new Error("Storage disabled"); return storage.get(key) ?? null; },
      setItem(key, value) { if (storageBlocked) throw new Error("Storage disabled"); storage.set(key, value); },
    } },
    document,
  });
  return { engine: exports, contexts, document, listeners, storage };
}

function reaches(node, target, seen = new Set()) {
  if (node === target) return true;
  if (seen.has(node)) return false;
  seen.add(node);
  return node.outputs.some((next) => reaches(next, target, seen));
}

for (const kind of ["correct", "wrong", "complete"]) {
  test(`${kind}: every scheduled oscillator reaches the audible destination`, () => {
    const { engine, contexts } = harness();
    engine.playAbiiSound(kind);
    const audio = contexts[0];
    assert.ok(audio.oscillators.length > 0);
    assert.equal(audio.gains[0].gain.value, 0.7);
    for (const oscillator of audio.oscillators) {
      assert.ok(reaches(oscillator, audio.destination), `${kind} has a disconnected oscillator`);
      assert.ok(oscillator.startTime >= audio.currentTime);
      assert.ok(oscillator.stopTime > oscillator.startTime);
      const envelope = oscillator.outputs[0];
      assert.ok(envelope.gain.events.some(([value]) => value > 0.001));
      oscillator.onended();
      assert.equal(oscillator.outputs.length, 0);
      assert.equal(envelope.outputs.length, 0);
    }
  });
}

test("completion replaces old voices without canceling its new notes and reuses context", () => {
  const { engine, contexts } = harness();
  engine.playAbiiSound("correct");
  const audio = contexts[0];
  const oldCount = audio.oscillators.length;
  engine.playAbiiSound("complete");
  assert.equal(contexts.length, 1);
  assert.ok(audio.oscillators.slice(0, oldCount).every((voice) => voice.stopTime < 1.1));
  assert.ok(audio.oscillators.slice(oldCount).every((voice) => voice.stopTime > 1.1));
});

test("muting and zero volume block previews; re-enabling restores scheduling", () => {
  const { engine, contexts } = harness();
  engine.setAbiiSoundEnabled(false);
  engine.playAbiiSound("correct");
  assert.equal(contexts.length, 0);
  engine.setAbiiSoundEnabled(true);
  engine.setAbiiSoundVolume(0);
  engine.playAbiiSound("wrong");
  assert.equal(contexts.length, 0);
  engine.setAbiiSoundVolume(70);
  engine.playAbiiSound("complete");
  assert.ok(contexts[0].oscillators.length > 0);
});

test("suspended previews resume before scheduling; rejected resume stays non-blocking", async () => {
  const allowed = harness({ state: "suspended" });
  allowed.engine.playAbiiSound("correct");
  assert.equal(allowed.contexts[0].oscillators.length, 0);
  await new Promise(setImmediate);
  assert.equal(allowed.contexts[0].resumeCalls, 1);
  assert.ok(allowed.contexts[0].oscillators.length > 0);
  const denied = harness({ state: "suspended", blocked: true });
  denied.engine.playAbiiSound("correct");
  await new Promise(setImmediate);
  assert.equal(denied.contexts[0].oscillators.length, 0);
});

test("hiding the tab cancels pending playback", async () => {
  const { engine, contexts, document, listeners } = harness({ state: "suspended" });
  engine.playAbiiSound("correct");
  document.visibilityState = "hidden";
  listeners.visibilitychange();
  await new Promise(setImmediate);
  assert.equal(contexts[0].oscillators.length, 0);
});

test("events persist independent choices, validate mismatches, and retain original defaults", () => {
  const { engine, contexts, storage } = harness();
  storage.set("abii-sounds-correct", "soft-drop");
  assert.equal(engine.getAbiiSoundPreferences().choices.correct, "classic");
  engine.setAbiiSoundSelection("correct", "soft-pop");
  engine.setAbiiSoundSelection("wrong", "silent");
  engine.playAbiiSound("wrong");
  assert.equal(contexts.length, 0);
  assert.equal(storage.get("abii-sounds-wrong"), "silent");
  assert.equal(storage.get("abii-sounds-correct"), "soft-pop");
  assert.equal(storage.get("abii-sounds-volume"), "70");
  engine.resetAbiiSoundPreferences();
  assert.equal(engine.getAbiiSoundVolume(), 42);
  assert.equal(engine.getAbiiSoundPreferences().choices.wrong, "classic");
  assert.equal(contexts.length, 0);
});

test("auditions complete through oscillator end, cancel by owner, and never change selections", () => {
  const { engine, contexts } = harness();
  const owner = Symbol("Settings");
  const states = [];
  engine.playAbiiSound("correct", { owner, variant: "soft-pop", onState: (state) => states.push(state) });
  assert.deepEqual(states, ["playing"]);
  const voices = contexts[0].oscillators.slice();
  voices.forEach((oscillator) => oscillator.onended());
  assert.deepEqual(states, ["playing", "ended"]);
  assert.equal(engine.getAbiiSoundPreferences().choices.correct, "classic");
  engine.playAbiiSound("wrong", { owner, onState: (state) => states.push(state) });
  engine.playAbiiSound("correct");
  assert.equal(states.at(-1), "canceled");
  const reviewVoice = contexts[0].oscillators.at(-1);
  const stopTime = reviewVoice.stopTime;
  engine.stopAbiiSound(owner);
  assert.equal(reviewVoice.stopTime, stopTime);
});

test("zero volume and newer requests reject stale suspended auditions", async () => {
  const { engine, contexts } = harness({ state: "suspended" });
  const states = [];
  engine.playAbiiSound("correct", { onState: (state) => states.push(state) });
  engine.setAbiiSoundVolume(0);
  await new Promise(setImmediate);
  assert.deepEqual(states, ["starting", "canceled"]);
  assert.equal(contexts[0].oscillators.length, 0);
});

test("blocked storage keeps in-memory choices without claiming persistence", () => {
  const { engine } = harness({ storageBlocked: true });
  engine.setAbiiSoundSelection("complete", "sweet-finish");
  engine.setAbiiSoundVolume(0);
  assert.equal(engine.getAbiiSoundPreferences().choices.complete, "sweet-finish");
  assert.equal(engine.getAbiiSoundPreferences().persisted, false);
  assert.equal(engine.getAbiiSoundPreferences().volume, 0);
});

test("all nine new effects reach the master graph and Review uses the saved event option", () => {
  const { engine, contexts } = harness();
  for (const [kind, entries] of Object.entries(catalog.ABII_SOUNDS)) {
    assert.equal(entries.map(({ id }) => id).filter((id) => id === "classic" || id === "silent").join(","), "classic,silent");
    assert.equal(entries.filter(({ tones }) => tones).length, 3);
    for (const option of entries.filter(({ tones }) => tones)) {
      engine.setAbiiSoundSelection(kind, option.id);
      const start = contexts[0]?.oscillators.length ?? 0;
      engine.playAbiiSound(kind);
      const audio = contexts[0];
      const added = audio.oscillators.slice(start);
      assert.equal(added.length, option.tones.length);
      assert.ok(added.every((voice) => reaches(voice, audio.destination)));
      assert.equal(added[0].frequency.value, option.tones[0][1]);
      added.forEach((voice) => voice.onended());
    }
  }
  assert.equal(contexts.length, 1);
});

test("a replacing audition begins after the prior voices stop", () => {
  const { engine, contexts } = harness();
  const owner = Symbol("Settings");
  engine.playAbiiSound("correct", { owner, variant: "gentle-sparkle" });
  const audio = contexts[0];
  const prior = audio.oscillators.slice();
  const states = [];
  engine.playAbiiSound("wrong", { owner, variant: "muted-tap", onState: (state) => states.push(state) });
  assert.deepEqual(states, ["playing"]);
  assert.ok(Math.min(...audio.oscillators.slice(prior.length).map((voice) => voice.startTime)) >=
    Math.max(...prior.map((voice) => voice.stopTime)));
});
