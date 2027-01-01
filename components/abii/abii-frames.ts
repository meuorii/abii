import * as art from "./abii-art";
import { book, card } from "./abii-props";

export type AbiiHeroMood =
  | "hero-dashboard" | "hero-subjects" | "hero-review" | "hero-review-setup" | "hero-quiz"
  | "hero-complete" | "hero-progress" | "hero-badges" | "hero-settings" | "hero-profile"
  | "hero-notifications";

export type AbiiModalMood =
  | "modal-create" | "modal-view" | "modal-update" | "modal-delete" | "modal-confirmation"
  | "modal-information" | "modal-logout";

export type AbiiToastMood = "toast-success" | "toast-warning" | "toast-info" | "toast-error";

export type AbiiStateMood = "state-empty" | "state-error" | "state-offline";

export type AbiiMood = AbiiStateMood | "idle" | "correct" | "wrong" | "results" | "welcome" | AbiiHeroMood | AbiiModalMood | AbiiToastMood;

/** Seconds per clip. Clips with loop: false play once. */
export const ABII_CLIPS: Record<AbiiMood, { duration: number; loop: boolean }> = {
  correct: { duration: 2, loop: false },
  wrong: { duration: 3.4, loop: false },
  results: { duration: 2.4, loop: true },
  welcome: { duration: 2.4, loop: false },
  idle: { duration: 3.2, loop: true },
  "hero-dashboard": { duration: 6, loop: true },
  "hero-subjects": { duration: 6, loop: true },
  "hero-review": { duration: 6, loop: true },
  "hero-review-setup": { duration: 6, loop: true },
  "hero-quiz": { duration: 6, loop: true },
  "hero-complete": { duration: 6, loop: true },
  "hero-progress": { duration: 6, loop: true },
  "hero-badges": { duration: 6, loop: true },
  "hero-settings": { duration: 6, loop: true },
  "hero-profile": { duration: 6, loop: true },
  "hero-notifications": { duration: 6, loop: true },
  "modal-create": { duration: 6, loop: true },
  "modal-view": { duration: 6, loop: true },
  "modal-update": { duration: 6, loop: true },
  "modal-delete": { duration: 6, loop: true },
  "modal-confirmation": { duration: 6, loop: true },
  "modal-information": { duration: 6, loop: true },
  "modal-logout": { duration: 6, loop: true },
  "toast-success": { duration: 6, loop: true },
  "toast-warning": { duration: 6, loop: true },
  "toast-info": { duration: 6, loop: true },
  "toast-error": { duration: 6, loop: true },
  "state-empty": { duration: 6, loop: true },
  "state-error": { duration: 6, loop: true },
  "state-offline": { duration: 6, loop: true },
};

const { PI, sin, cos, abs, max, min } = Math;
const TAU = 2 * PI;

const move = (content: string, transform: string) => `<g transform="${transform}">${content}</g>`;
const rotate = (content: string, angle: number, x: number, y: number) =>
  move(content, `rotate(${angle.toFixed(2)} ${x} ${y})`);

function ramp(t: number, from: number, to: number) {
  const x = min(1, max(0, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

const blinkAt = (t: number, start: number, length = 0.16) =>
  max(0, 1 - abs(t - start - length / 2) / (length / 2));

/** Crouch, fly, land. Returns [vertical offset, squash]. */
function jump(t: number, start: number, height = 110): [number, number] {
  const x = t - start;
  if (x < 0 || x > 0.95) return [0, 0];
  if (x < 0.18) return [0, 0.09 * sin((PI * x) / 0.18)];
  if (x < 0.68) {
    const p = (x - 0.18) / 0.5;
    return [-height * 4 * p * (1 - p), -0.05 * sin(PI * p)];
  }
  return [0, 0.1 * sin((PI * (x - 0.68)) / 0.27)];
}

type Mouth = "closed" | "gentle" | "small" | "big" | "sad" | "oh";

type Pose = {
  back?: string;
  front?: string;
  dy?: number;
  squash?: number;
  head?: number;
  headDrop?: number;
  breath?: number;
  mouth?: Mouth;
  /** Small hop of the whole mouth right after it switches pose, 0 to 1. */
  mouthBounce?: number;
  eyes?: "open" | "happy" | "sad";
  blink?: number;
  /** Extra rosy cheeks, 0 to 1. */
  blush?: number;
  ears?: number;
  tail?: number;
  extra?: string;
};

const MOUTHS: Record<Mouth, string> = {
  closed: art.closedMouth,
  gentle: art.gentleMouth,
  small: art.smallMouth,
  big: art.bigMouth,
  sad: art.sadMouth,
  get oh() {
    return ohFace;
  },
};

/** Seconds the small mouth shows between closed and big. */
const IN_BETWEEN = 0.08;

/** Cartoon lip sync: closed, small, big while open, then small and closed again. */
function lipSync(t: number, openAt: number, closeAt: number): Pick<Pose, "mouth" | "mouthBounce"> {
  let mouth: Mouth = "closed";
  if (t >= openAt && t < closeAt + IN_BETWEEN) {
    mouth = t < openAt + IN_BETWEEN || t >= closeAt ? "small" : "big";
  }
  const switches = [openAt, openAt + IN_BETWEEN, closeAt, closeAt + IN_BETWEEN];
  return { mouth, mouthBounce: max(...switches.map((at) => blinkAt(t, at, IN_BETWEEN))) };
}

function face({ mouth = "closed", mouthBounce = 0, eyes = "open", blink = 0 }: Pose) {
  let eyeArt = art.happyEyes;
  if (eyes !== "happy") {
    const scale = max(0.08, 1 - blink);
    eyeArt = move(art.eyeL + art.eyeR, `translate(0 ${(343 * (1 - scale)).toFixed(1)}) scale(1 ${scale.toFixed(3)})`);
    if (eyes === "sad") eyeArt += art.sadBrows;
  }
  return eyeArt + art.nose + move(MOUTHS[mouth], `translate(0 ${(4 * mouthBounce).toFixed(1)})`);
}

const rosyCheeks = (strength: number) =>
  `<g opacity="${strength.toFixed(2)}">` +
  [420, 840]
    .map((x) => `<ellipse cx="${x}" cy="447" rx="72" ry="52" fill="url(#abii-blush)"/>`)
    .join("") +
  "</g>";

function compose(pose: Pose) {
  const {
    back = "", front = "", dy = 0, squash = 0, head = 0, headDrop = 0, breath = 0,
    blush = 0, ears = 0, tail = 0, extra = "",
  } = pose;
  const headArt = move(
    rotate(
      rotate(art.earL, -ears, 395, 300) + rotate(art.earR, ears, 865, 300) + art.headBase + (blush > 0 ? rosyCheeks(blush) : "") + face(pose),
      head, 630, 575,
    ),
    `translate(0 ${(headDrop - breath * 6).toFixed(1)})`,
  );
  const body = move(
    art.body,
    `translate(626 1000) scale(${(1 + breath * 0.008).toFixed(4)} ${(1 + breath * 0.014).toFixed(4)}) translate(-626 -1000)`,
  );
  const otter = move(
    rotate(art.tail, tail, 858, 960) + back + art.legs + body + front + headArt,
    `translate(0 ${dy.toFixed(1)}) translate(630 1155) scale(${(1 + squash).toFixed(4)} ${(1 - squash).toFixed(4)}) translate(-630 -1155)`,
  );
  const shadowScale = 1 + dy / 600;
  const floor = move(art.floor, `translate(630 1165) scale(${shadowScale.toFixed(3)}) translate(-630 -1165)`);
  return floor + otter + extra;
}

const restingPaws = (breath: number) => move(art.restArmL + art.restArmR, `translate(0 ${(-breath * 7).toFixed(1)})`);

const raisedArms = (left: number, right: number) =>
  rotate(art.waveArmL, left, 455, 615) + rotate(art.waveArmR, right, 797, 615);

function confetti(t: number, duration: number) {
  return art.confettiPieces
    .map(([x, phase, color, angle, speed]) => {
      const y = -100 + ((phase + (speed * t) / duration) % 1) * 1400;
      const drift = x + 30 * sin(angle + (TAU * t * 2) / duration);
      const spin = (angle * 57 + (360 * speed * t * 2) / duration) % 360;
      return `<rect x="-11" y="-7" width="22" height="14" rx="3" fill="${color}" transform="translate(${drift.toFixed(0)} ${y.toFixed(0)}) rotate(${spin.toFixed(0)})"/>`;
    })
    .join("");
}

function idle(t: number) {
  const breath = (1 - cos((TAU * t) / 1.6)) / 2;
  const sway = sin((TAU * t) / 3.2);
  return compose({
    front: restingPaws(breath), breath, blink: blinkAt(t, 1.5) + blinkAt(t, 2.6), tail: 4 * sway, head: 1.2 * sway,
    mouth: "gentle", blush: 0.4,
  });
}

function welcome(t: number) {
  const angle = (t < 1.8 ? 14 * sin((TAU * t) / 0.6) : 0) + 4;
  return compose({
    back: rotate(art.waveArmL, angle, 455, 615), front: art.restArmR,
    breath: (1 - cos((TAU * t) / 1.2)) / 2,
    head: -4 * ramp(t, 0, 0.3) + 4 * ramp(t, 1.9, 2.3),
    blink: blinkAt(t, 2), tail: 7 * sin((TAU * t) / 0.8), ...lipSync(t, 0.25, 1.85),
    eyes: t >= 0.8 && t < 1.3 ? "happy" : "open",
    blush: ramp(t, 0.55, 0.85) - ramp(t, 1.6, 2),
  });
}

/** Resting paws swung in from the shoulders. 0 rests on the tummy. */
const clappingPaws = (angle: number) =>
  rotate(art.restArmL, -angle, 455, 615) + rotate(art.restArmR, angle, 797, 615);

function correct(t: number) {
  const [dy, squash] = jump(t, 0.45, 60);
  // 0 at both ends of the clip, 1 while celebrating.
  const joy = ramp(t, 0.45, 0.7) - ramp(t, 1.45, 1.8);
  // Lift the paws, clap twice (0.85s and 1.2s), then lower them.
  const claps = blinkAt(t, 0.72, 0.26) + blinkAt(t, 1.07, 0.26);
  const angle = 30 * (ramp(t, 0.45, 0.7) - ramp(t, 1.4, 1.75)) + 22 * ramp(claps, 0, 1);
  return compose({
    front: clappingPaws(angle), dy, squash,
    ...lipSync(t, 0.5, 1.55), blush: joy,
    eyes: t >= 0.6 && t < 1.45 ? "happy" : "open",
    blink: blinkAt(t, 0.2) + blinkAt(t, 1.85),
    ears: 7 * sin((TAU * t) / 0.5) * joy, tail: 12 * sin((TAU * t) / 0.4) * joy,
    head: 3 * sin((TAU * t) / 0.8) * joy,
  });
}

function wrong(t: number) {
  if (t < 1.7) {
    const droop = ramp(t, 0, 0.45) - ramp(t, 1.35, 1.7);
    const sad = t > 0.15;
    return compose({
      front: restingPaws(0), head: -7 * droop, headDrop: 34 * droop,
      mouth: sad ? "sad" : "closed", eyes: sad ? "sad" : "open", ears: -14 * droop, tail: -9 * droop, blink: blinkAt(t, 0.07),
    });
  }
  const up = ramp(t, 1.75, 2.05) - ramp(t, 3, 3.35);
  const [dy] = jump(t, 2, 45);
  const pump = t > 2 && t < 2.8 ? 10 * sin((TAU * (t - 2)) / 0.4) : 0;
  // Cross-fade the right paw from resting on the tummy to raised, and back.
  const raised = ramp(up, 0.2, 0.6);
  const fade = (content: string, opacity: number) => `<g opacity="${opacity.toFixed(2)}">${content}</g>`;
  return compose({
    back: raised > 0 ? fade(rotate(art.waveArmR, 38 - 38 * up - pump, 797, 615), raised) : "",
    front: art.restArmL + fade(art.restArmR, 1 - raised),
    dy, mouth: t >= 1.95 && t < 3 ? "small" : "closed", eyes: t > 2.1 && t < 2.9 ? "happy" : "open",
    blink: blinkAt(t, 1.62),
    head: 5 * up, ears: 4 * up, tail: 9 * sin((TAU * t) / 0.5) * up,
  });
}

const SPARKLES = [
  [265, 210, 46, 0], [1000, 170, 56, 0.12], [1070, 420, 38, 0.24], [205, 430, 34, 0.34],
] as const;

/** Four-point stars around the head that pop in and out, one after another. */
function sparkles(t: number, from: number) {
  return SPARKLES.map(([x, y, size, delay]) => {
    const grow = blinkAt(t, from + delay, 0.5);
    if (grow === 0) return "";
    return `<path d="M0,-1 Q0.12,-0.12 1,0 Q0.12,0.12 0,1 Q-0.12,0.12 -1,0 Q-0.12,-0.12 0,-1Z" fill="#FFC857" transform="translate(${x} ${y}) scale(${(size * grow).toFixed(1)})"/>`;
  }).join("");
}

function results(t: number) {
  const beat = sin((TAU * t) / 1.2);
  // Closed smile, excited, blink, happy ^ ^, then close again.
  const happy = t >= 0.8 && t < 1.6;
  return compose({
    back: raisedArms(-6 + 10 * beat, 6 + 10 * beat), dy: -55 * abs(beat),
    squash: 0.05 * max(0, 1 - abs(beat) * 3), head: 6 * beat, ...lipSync(t, 0.2, 2.05),
    eyes: happy ? "happy" : "open",
    blink: blinkAt(t, 0.5),
    ears: 6 * beat, tail: 14 * sin((TAU * t) / 0.6),
    extra: confetti(t, 2.4) + sparkles(t, 0.8),
  });
}

// Page hero clips: 6 second loops that start and end in the same pose.
// No confetti, sparkles or squash, so the hero stays calm and the head keeps its shape.

/** Breathing, blinking, tail sway and a gentle smile shared by the hero clips. */
function calm(t: number) {
  return {
    breath: (1 - cos((TAU * t) / 3)) / 2,
    // Clips that settle keep running past 6s, so blinking carries on there.
    blink: t < 6 ? blinkAt(t, 0.9) + blinkAt(t, 5.2) : blinkAt(t % 4, 1.2),
    tail: 4 * sin((TAU * t) / 3),
    mouth: "gentle" as Mouth,
    blush: 0.35,
  };
}

/** 0 outside the window, eases to 1 between `from` and `to`. */
const during = (t: number, from: number, to: number, ease = 0.3) =>
  ramp(t, from, from + ease) - ramp(t, to - ease, to);

function heroDashboard(t: number) {
  const base = calm(t);
  const wave = during(t, 1.4, 3.4);
  return compose({
    ...base,
    back: rotate(art.waveArmL, 4 + 14 * wave * sin((TAU * (t - 1.4)) / 0.6), 455, 615),
    front: art.restArmR,
    head: -4 * wave,
    eyes: t >= 1.9 && t < 2.7 ? "happy" : "open",
    mouth: wave > 0.5 ? "big" : "gentle",
  });
}

/**
 * Abii holds something in the resting paws and, once per loop, lifts it a little
 * to show it off. The prop and arms move together, so the grip never slips.
 */
function showcase(t: number, prop: string, tilt: number) {
  const base = calm(t);
  const show = during(t, 1.6, 4.2, 0.6);
  const lift = 30 + 18 * show + 7 * base.breath;
  return compose({
    ...base,
    front: move(move(prop, "translate(0 34)") + clappingPaws(5), `translate(0 ${(-lift).toFixed(1)})`),
    head: tilt * show,
    eyes: t >= 2.4 && t < 3.5 ? "happy" : "open",
    mouth: show > 0.5 ? "big" : "gentle",
    blush: 0.35 + 0.4 * show,
    ears: 4 * show,
    tail: base.tail + 8 * show * sin((TAU * t) / 0.6),
  });
}

const heroSubjects = (t: number) => showcase(t, book, -5);
const heroReview = (t: number) => showcase(t, card, 5);

function heroReviewSetup(t: number) {
  const base = calm(t);
  const hop = t >= 1.6 && t < 2.6 ? abs(sin(TAU * (t - 1.6))) : 0;
  return compose({
    ...base,
    front: restingPaws(base.breath),
    dy: -34 * hop,
    ears: 6 * hop,
    tail: base.tail + 10 * during(t, 1.5, 2.9) * sin((TAU * t) / 0.4),
    mouth: t >= 1.5 && t < 2.8 ? "big" : "gentle",
  });
}

function heroQuiz(t: number) {
  const base = calm(t);
  return compose({
    ...base,
    front: restingPaws(base.breath),
    headDrop: 18 * during(t, 2.4, 3.6, 0.6),
    eyes: t >= 2.8 && t < 3.3 ? "happy" : "open",
  });
}

function heroComplete(t: number) {
  const base = calm(t);
  const [dy] = jump(t, 1.4, 36);
  const joy = during(t, 1.4, 3.6);
  const claps = blinkAt(t, 2.35, 0.3) + blinkAt(t, 2.75, 0.3);
  return compose({
    ...base,
    front: clappingPaws(30 * during(t, 2.05, 3.4) + 22 * min(1, claps)),
    dy,
    ears: 6 * joy * sin((TAU * t) / 0.5),
    blush: 0.35 + 0.65 * joy,
    eyes: joy > 0.5 ? "happy" : "open",
    mouth: joy > 0.3 ? "big" : "gentle",
  });
}

function heroProgress(t: number) {
  const base = calm(t);
  const proud = during(t, 1.5, 3.7);
  const nod = t >= 1.8 && t < 3.2 ? abs(sin((PI * (t - 1.8)) / 0.7)) : 0;
  return compose({
    ...base,
    front: restingPaws(base.breath),
    headDrop: 24 * nod - 8 * proud,
    blush: 0.35 + 0.4 * proud,
    eyes: proud > 0.5 ? "happy" : "open",
  });
}

function heroBadges(t: number) {
  const base = calm(t);
  const up = during(t, 1.5, 3.8, 0.45);
  const arms = -18 + 22 * up;
  return compose({
    ...base,
    back: raisedArms(arms, -arms),
    ears: 6 * up,
    blush: 0.35 + 0.5 * up,
    eyes: t >= 2.1 && t < 3.2 ? "happy" : "open",
    mouth: up > 0.5 ? "big" : "gentle",
  });
}

function heroSettings(t: number) {
  const base = calm(t);
  const tilt = during(t, 1.4, 4.4, 0.5);
  return compose({
    ...base,
    front: restingPaws(base.breath),
    head: 9 * tilt * sin((TAU * (t - 1.4)) / 3),
  });
}

function heroProfile(t: number) {
  const base = calm(t);
  const wave = during(t, 1.5, 3.7, 0.4);
  const lift = -(30 * wave + 9 * wave * sin((TAU * (t - 1.5)) / 0.55));
  return compose({
    ...base,
    front: art.restArmL + rotate(art.restArmR, lift, 790, 565),
    head: 4 * wave,
    blush: 0.35 + 0.65 * wave,
    eyes: t >= 2.2 && t < 3 ? "happy" : "open",
  });
}

function heroNotifications(t: number) {
  const base = calm(t);
  const alert = during(t, 1.6, 3.6, 0.2);
  return compose({
    ...base,
    front: restingPaws(base.breath),
    head: 8 * alert,
    headDrop: -10 * alert,
    ears: 14 * during(t, 1.6, 2.6, 0.15) * sin((TAU * t) / 0.25),
    mouth: t >= 1.7 && t < 3 ? "small" : "gentle",
  });
}

// Modal clips: one gesture near the start, then quiet breathing so it never competes with the dialog.

/** Both paws go up and out, then come together for one clap. */
function modalCreate(t: number) {
  const base = calm(t);
  const open = during(t, 0.3, 1.45, 0.35);
  const clap = during(t, 1.25, 2.3, 0.25);
  const joy = during(t, 0.3, 2.8);
  return compose({
    ...base,
    front: move(clappingPaws(-24 * open + 40 * clap), `translate(0 ${(-26 * open).toFixed(1)})`),
    ears: 7 * joy,
    blush: 0.35 + 0.5 * joy,
    eyes: t >= 1.5 && t < 2.4 ? "happy" : "open",
    mouth: joy > 0.3 ? "big" : "gentle",
  });
}

/** Leans in to take a look, then smiles. */
function modalView(t: number) {
  const base = calm(t);
  const peek = during(t, 0.4, 2.6, 0.5);
  return compose({
    ...base,
    front: restingPaws(base.breath),
    head: -10 * peek,
    headDrop: 14 * peek,
    ears: 5 * peek,
    eyes: t >= 2.5 && t < 3.4 ? "happy" : "open",
  });
}

/** Two small nods. */
function modalUpdate(t: number) {
  const base = calm(t);
  const nod = t >= 0.5 && t < 1.9 ? abs(sin((PI * (t - 0.5)) / 0.7)) : 0;
  return compose({
    ...base,
    front: clappingPaws(14 * during(t, 0.3, 2.4)),
    headDrop: 30 * nod,
    eyes: t >= 2 && t < 2.9 ? "happy" : "open",
  });
}

/** Paws held together, a worried face and a slow head shake. */
function modalDelete(t: number) {
  const base = calm(t);
  const shake = during(t, 0.5, 2.9, 0.4);
  return compose({
    ...base,
    front: move(clappingPaws(34), `translate(0 ${(-24 - 6 * base.breath).toFixed(1)})`),
    head: 6 * shake * sin((TAU * (t - 0.5)) / 1.2),
    headDrop: 16,
    ears: -12,
    tail: -7,
    mouth: "sad",
    eyes: "sad",
    blush: 0,
  });
}

/** A curious tilt and a double blink: "are you sure?" */
function modalConfirmation(t: number) {
  const base = calm(t);
  const ask = during(t, 0.4, 3.4, 0.45);
  return compose({
    ...base,
    front: restingPaws(base.breath),
    head: 11 * ask,
    ears: 6 * ask,
    blink: blinkAt(t, 1.3) + blinkAt(t, 1.6) + blinkAt(t, 5.2),
    mouth: ask > 0.5 ? "small" : "gentle",
  });
}

/** Lifts one paw and talks, as if explaining. */
function modalInformation(t: number) {
  const base = calm(t);
  const talk = during(t, 0.4, 3.2, 0.4);
  const beat = talk * sin((TAU * (t - 0.4)) / 0.8);
  return compose({
    ...base,
    front: art.restArmL + rotate(art.restArmR, -28 * talk - 6 * beat, 790, 565),
    head: 3 * talk,
    headDrop: 5 * beat,
    mouth: talk > 0.5 && beat > -0.2 ? "big" : "gentle",
  });
}

/** A small goodbye wave with a soft smile. */
function modalLogout(t: number) {
  const base = calm(t);
  const wave = during(t, 0.4, 3, 0.4);
  return compose({
    ...base,
    back: rotate(art.waveArmL, 4 + 11 * wave * sin((TAU * (t - 0.4)) / 0.8), 455, 615),
    front: art.restArmR,
    head: -5 * wave,
    eyes: t >= 3 && t < 3.8 ? "happy" : "open",
    blush: 0.35 + 0.2 * wave,
  });
}

// Toast clips: Abii pops up from the bottom edge, makes one quick gesture, then breathes quietly.

/** Rises from below the card, overshoots a little, then rests. */
const popUp = (t: number) => 420 * (1 - ramp(t, 0, 0.32)) - 22 * blinkAt(t, 0.28, 0.26);

/** A small surprised "o" mouth with raised brows. */
const ohFace =
  `<path d="M630,406 L630,444" fill="none" stroke="#262223" stroke-width="12" stroke-linecap="round"/>` +
  `<ellipse cx="630" cy="472" rx="24" ry="30" fill="url(#abii-mouth-in)" stroke="#262223" stroke-width="11"/>` +
  `<path d="M478,286 Q506,266 536,278 M724,278 Q754,266 782,286" fill="none" stroke="#262223" stroke-width="10" stroke-linecap="round"/>`;

function toastSuccess(t: number) {
  const base = calm(t);
  // Both paws shoot up to cheer, then settle a little lower and stay there.
  const up = during(t, 0.3, 6, 0.3);
  const cheer = during(t, 0.35, 2, 0.25);
  const arms = 34 * (1 - up) + 10 * (1 - cheer) - 6 * blinkAt(t, 0.95, 0.45);
  return compose({
    ...base,
    back: raisedArms(-arms, arms),
    dy: popUp(t) + jump(t, 0.55, 40)[0],
    ears: 7 * cheer,
    eyes: t >= 0.7 && t < 1.7 ? "happy" : "open",
    mouth: t < 0.45 ? "closed" : t < 1.9 ? "big" : "gentle",
    blush: 0.35 + 0.4 * during(t, 0.5, 2.2),
  });
}

function toastWarning(t: number) {
  const base = calm(t);
  const alert = during(t, 0.3, 2.6, 0.25);
  const wag = during(t, 0.55, 1.75, 0.15) * sin((TAU * (t - 0.55)) / 0.6);
  return compose({
    ...base,
    back: rotate(art.waveArmR, 10 + 12 * wag, 797, 615),
    front: art.restArmL,
    dy: popUp(t),
    head: -4 * alert,
    headDrop: -8 * alert,
    ears: 10 * alert,
    mouth: alert > 0.5 ? "oh" : "closed",
    blush: 0.2,
  });
}

function toastInfo(t: number) {
  const base = calm(t);
  const show = during(t, 0.35, 6, 0.4);
  return compose({
    ...base,
    // The paw opens out toward the message on the right.
    back: rotate(art.waveArmR, 44 + 26 * (1 - show) - 6 * blinkAt(t, 0.9, 0.5), 797, 615),
    front: art.restArmL,
    dy: popUp(t),
    head: 7 * show,
    blink: blinkAt(t, 1.1) + blinkAt(t, 3.6),
    mouth: t >= 0.5 && t < 1.6 ? "big" : "gentle",
  });
}

function toastError(t: number) {
  const base = calm(t);
  const sorry = ramp(t, 0.3, 0.75);
  return compose({
    ...base,
    front: move(clappingPaws(34), `translate(0 ${(-24 - 8 * blinkAt(t, 1, 0.5) - 6 * base.breath).toFixed(1)})`),
    dy: popUp(t),
    head: -6 * sorry,
    headDrop: 26 * sorry,
    ears: -13 * sorry,
    tail: -7,
    mouth: "sad",
    eyes: "sad",
    blush: 0,
  });
}

// Empty, error and offline screens: 6 second loops.
const stroke = (d: string, width: number, color: string, opacity = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity.toFixed(2)}"/>`;

/** Holds up a first card with a plus on it. */
function stateEmpty(t: number) {
  const base = calm(t);
  const show = during(t, 1.2, 4.6, 0.5);
  const plus = stroke("M627,685 V775 M582,730 H672", 22, "#D9547D", 0.35 + 0.65 * during(t, 2, 4.4, 0.25));
  const sparks = [[300, 420, 2.1], [960, 520, 2.5], [880, 200, 2.9]]
    .map(([x, y, from]) => stroke(`M${x - 30},${y} H${x + 30} M${x},${y - 30} V${y + 30}`, 14, "#F8769C", during(t, from, from + 1.4)))
    .join("");
  return compose({
    ...base,
    front: move(move(card + plus, "translate(0 34)") + clappingPaws(5), `translate(0 ${(-(30 + 34 * show + 7 * base.breath)).toFixed(1)})`),
    head: 7 * show, ears: 5 * show, blush: 0.35 + 0.4 * show,
    tail: base.tail + 9 * show * sin((TAU * t) / 0.6),
    eyes: t > 2.6 && t < 3.6 ? "happy" : "open",
    mouth: show > 0.5 ? "big" : "gentle",
    extra: sparks,
  });
}

/** Dizzy, with stars circling, then shakes it off. */
function stateError(t: number) {
  const base = calm(t);
  const turn = (TAU * t) / 2;
  const dizzy = 1 - during(t, 4.4, 5.8, 0.3);
  const stars = [0, 1, 2]
    .map((i) => {
      const angle = turn + (i * TAU) / 3;
      const x = 630 + 300 * cos(angle);
      const y = 80 + 55 * sin(angle);
      const arms = `M${x - 30},${y} H${x + 30} M${x},${y - 30} V${y + 30} M${x - 19},${y - 19} L${x + 19},${y + 19} M${x + 19},${y - 19} L${x - 19},${y + 19}`;
      return stroke(arms, 10, "#F5B83D", dizzy);
    })
    .join("");
  return compose({
    ...base,
    front: restingPaws(base.breath),
    head: 8 * sin(turn) * dizzy, headDrop: 10 * cos(turn) * dizzy,
    eyes: dizzy > 0.5 ? "sad" : "happy", blink: dizzy > 0.5 ? 0.6 : 0,
    mouth: dizzy > 0.5 ? "oh" : "big",
    extra: stars,
  });
}

/** Naps while there is no connection, then wakes with a start. */
function stateOffline(t: number) {
  const base = calm(t);
  const awake = during(t, 4.2, 5.8, 0.25);
  const slow = (1 - cos((TAU * t) / 2)) / 2;
  const zees = [0, 1, 2]
    .map((i) => {
      const p = (t / 2 + i / 3) % 1;
      const x = 850 + 140 * p;
      const y = 240 - 260 * p;
      const size = 34 + 38 * p;
      return stroke(`M${x},${y - size} h${size} l${-size},${size} h${size}`, 10 + 8 * p, "#D9547D", sin(PI * p) * (1 - awake));
    })
    .join("");
  const alarm = stroke("M935,70 V170 M935,222 V224", 30, "#D9547D", awake);
  return compose({
    ...base,
    breath: slow, front: restingPaws(slow),
    head: 12 * (1 - awake), headDrop: 30 * (1 - awake), ears: -8 * (1 - awake),
    blink: 1 - awake, mouth: awake > 0.5 ? "oh" : "gentle", blush: 0.5,
    tail: 2 * sin((TAU * t) / 3),
    extra: zees + alarm,
  });
}

const CLIPS: Record<AbiiMood, (t: number) => string> = {
  idle, welcome, correct, wrong, results,
  "hero-dashboard": heroDashboard,
  "hero-subjects": heroSubjects,
  "hero-review": heroReview,
  "hero-review-setup": heroReviewSetup,
  "hero-quiz": heroQuiz,
  "hero-complete": heroComplete,
  "hero-progress": heroProgress,
  "hero-badges": heroBadges,
  "hero-settings": heroSettings,
  "hero-profile": heroProfile,
  "hero-notifications": heroNotifications,
  "modal-create": modalCreate,
  "modal-view": modalView,
  "modal-update": modalUpdate,
  "modal-delete": modalDelete,
  "modal-confirmation": modalConfirmation,
  "modal-information": modalInformation,
  "modal-logout": modalLogout,
  "toast-success": toastSuccess,
  "toast-warning": toastWarning,
  "toast-info": toastInfo,
  "toast-error": toastError,
  "state-empty": stateEmpty,
  "state-error": stateError,
  "state-offline": stateOffline,
};

/** SVG markup for one moment of a clip. All content is static art, never user input. */
export function abiiFrame(mood: AbiiMood, seconds: number) {
  return `<defs>${art.defs}</defs>${CLIPS[mood](seconds)}`;
}
