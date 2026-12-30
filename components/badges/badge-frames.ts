// Vector badges, drawn in a 200 x 200 box. A badge is a pure function of time, like
// Abii's frames, so the same drawings can be used by the web and, later, the mobile app.
import type { BadgeId, BadgeRarity } from "../../lib/badges/types";
import { restArmL, restArmR } from "../abii/abii-art";
import { abiiFrame } from "../abii/abii-frames";

export type VectorBadgeId = BadgeId | `medal-${BadgeRarity}`;

/** Seconds per loop, shared by every badge and medal. */
export const BADGE_DURATION = 3.6;

/** The moment used as the still picture (locked or reduced motion). */
export const badgeStill = (id: VectorBadgeId) => (id === "hello-abii" ? 1.1 : 2.8);

type Tone = { edge: string; rim: string; top: string; bottom: string; ray: string };

const SOFT: Tone = { edge: "#f8a9be", rim: "#ffe6ec", top: "#ffeef2", bottom: "#fccbd7", ray: "#ffffff" };
const MEDIUM: Tone = { edge: "#f46f95", rim: "#ffc9d6", top: "#ffe1e8", bottom: "#f9a3b9", ray: "#ffffff" };

const STRONG: Tone = { edge: "#e84d79", rim: "#fbb6c8", top: "#ffdfe7", bottom: "#f793ae", ray: "#ffffff" };

const TONES: Record<BadgeId, Tone> = {
  "hello-abii": SOFT, "card-creator": SOFT, "quiz-rookie": SOFT, "little-explorer": SOFT,
  "weekly-wonder": SOFT, "growing-knowledge": SOFT,
  "getting-into-rhythm": MEDIUM, "dedicated-otter": MEDIUM, "sharp-mind": MEDIUM, "recall-detective": MEDIUM,
  "finish-line": MEDIUM, "halfway-genius": MEDIUM, "perfect-pearl": MEDIUM, "study-superstar": MEDIUM,
  "enumeration-expert": STRONG, "memory-pro": STRONG, "mastermind-abii": STRONG, "ultimate-scholar": STRONG,
};

const { PI, sin, abs, min, max } = Math;

function ramp(t: number, from: number, to: number) {
  const x = min(1, max(0, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

/** 0 to 1 with a small overshoot, for things that pop into place. */
function pop(t: number, start: number, length = 0.35) {
  const x = min(1, max(0, (t - start) / length));
  return x === 0 ? 0 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
}

const scaleAt = (content: string, s: number, x: number, y: number) =>
  `<g transform="translate(${x} ${y}) scale(${s.toFixed(3)}) translate(${-x} ${-y})">${content}</g>`;

/** Pointy-top hexagon around 100,100. */
const hex = (r: number) =>
  [-90, -30, 30, 90, 150, 210]
    .map((a, i) => {
      const x = 100 + r * Math.cos((a * PI) / 180);
      const y = 100 + r * Math.sin((a * PI) / 180);
      return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join("") + "Z";

/** A rounded hexagon: the stroke in the same colour rounds off the corners. */
const roundedHex = (r: number, fill: string) =>
  `<path d="${hex(r - 6)}" fill="${fill}" stroke="${fill}" stroke-width="12" stroke-linejoin="round"/>`;

function frame(tone: Tone, motif: string) {
  const rays = Array.from({ length: 12 }, (_, i) =>
    `<path d="M100,100 L92,-20 L108,-20 Z" transform="rotate(${i * 30} 100 100)" fill="${tone.ray}" opacity="0.3"/>`,
  ).join("");
  return (
    `<defs><linearGradient id="abii-badge-face" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${tone.top}"/><stop offset="1" stop-color="${tone.bottom}"/></linearGradient>` +
    `<clipPath id="abii-badge-clip"><path d="${hex(80)}"/></clipPath></defs>` +
    roundedHex(98, tone.edge) +
    roundedHex(91, tone.rim) +
    roundedHex(83, "url(#abii-badge-face)") +
    `<g clip-path="url(#abii-badge-clip)">${rays}${motif}</g>`
  );
}

const check = (x: number, y: number, size: number, color: string, width: number) =>
  `<path d="M${x - size},${y} L${x - size * 0.25},${y + size * 0.7} L${x + size},${y - size * 0.7}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Abii's arm and paw around the book, in the mascot's own 1254 units so the skin matches.
const HUG_ARM =
  "M770,585 C850,585 930,625 972,700 C1006,765 990,850 930,884 C880,910 815,892 800,852 C850,840 900,800 898,745 C895,680 830,640 770,628 Z";
const HUG_PAW =
  "M975,742 C992,800 968,862 912,880 C868,894 818,886 802,862 C790,845 798,830 815,826 C796,815 795,790 815,781 C802,766 808,742 832,739 C858,734 878,748 896,752 C910,720 958,706 975,742 Z";

const skin = (d: string) => `<path d="${d}" fill="url(#abii-skin)"/><path d="${d}" fill="url(#abii-rim)"/>`;

const huggedBook =
  skin(HUG_ARM) +
  `<g transform="rotate(8 800 725)">` +
  `<rect x="690" y="578" width="222" height="290" rx="30" fill="#c93f66"/>` +
  `<path d="M700,590 Q700,578 712,578 H884 Q904,578 904,598 V626 H700 Z" fill="#fff6f2"/>` +
  `<path d="M712,598 H896" stroke="#f0d5d5" stroke-width="7" fill="none"/>` +
  `<rect x="682" y="606" width="220" height="268" rx="28" fill="#f0577f"/>` +
  `<path d="M724,610 V870" stroke="#d63f69" stroke-width="12" fill="none" stroke-linecap="round"/>` +
  `<path d="M820,606 H866 V692 L843,672 L820,692 Z" fill="#ffd36b"/></g>` +
  skin(HUG_PAW) +
  `<path d="M815,826 C835,832 852,832 868,826 M815,781 C835,790 855,792 872,786" fill="none" stroke="#e2808f" stroke-width="8" stroke-linecap="round"/>`;

/** Official Abii waving, head and body only, hugging a book. */
function helloAbii(t: number) {
  // The resting right arm makes way for the arm that wraps around the book.
  const otter = abiiFrame("welcome", min(t, 2.39)).replace(restArmR, "");
  const wave = sin(PI * ramp(t, 0.2, 1.9));
  const accents =
    wave > 0.05
      ? `<path d="M37,68 L33,57 M48,64 L49,53" stroke="#f46f95" stroke-width="4" stroke-linecap="round" fill="none" opacity="${wave.toFixed(2)}"/>`
      : "";
  return `<g transform="translate(-2 18) scale(0.165)">${otter}<g transform="translate(816 704) scale(1.1) translate(-850 -730)">${huggedBook}</g></g>${accents}`;
}

/** A week on a calendar: seven days are checked one after another, then the star lands. */
function weeklyWonder(t: number) {
  const cells = Array.from({ length: 7 }, (_, i) => {
    const x = i < 4 ? 67 + i * 22 : 78 + (i - 4) * 22;
    const y = i < 4 ? 112 : 137;
    const s = pop(t, 0.3 + i * 0.18);
    return (
      `<rect x="${x - 9}" y="${y - 10}" width="18" height="20" rx="4" fill="#ffdbe4"/>` +
      (s > 0 ? scaleAt(check(x, y, 5, "#f4527f", 3.4), s, x, y) : "")
    );
  }).join("");
  const calendar =
    `<rect x="47" y="70" width="106" height="90" rx="14" fill="#e9829c" opacity="0.35"/>` +
    `<rect x="47" y="66" width="106" height="90" rx="14" fill="#fffafb"/>` +
    `<path d="M47,96 V80 Q47,66 61,66 H139 Q153,66 153,80 V96 Z" fill="#f76b92"/>` +
    [70, 130].map((x) => `<rect x="${x - 4}" y="56" width="8" height="22" rx="4" fill="#ffffff" stroke="#f0809e" stroke-width="2"/>`).join("");
  const landed = pop(t, 1.7, 0.45);
  const hop = t > 2.3 && t < 3.1 ? abs(sin((PI * (t - 2.3)) / 0.4)) : 0;
  const star =
    `<path d="M100,32 L107,47 L123,49 L111,60 L114,77 L100,69 L86,77 L89,60 L77,49 L93,47 Z" fill="#f4527f" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>`;
  return calendar + cells + (landed > 0 ? `<g transform="translate(0 ${(-7 * hop).toFixed(1)})">${scaleAt(star, landed, 100, 56)}</g>` : "");
}

/** A four point sparkle that grows and shrinks where it is. */
const twinkle = (x: number, y: number, size: number, amount: number) =>
  amount <= 0
    ? ""
    : `<path d="M0,-1 Q0.12,-0.12 1,0 Q0.12,0.12 0,1 Q-0.12,0.12 -1,0 Q-0.12,-0.12 0,-1Z" fill="#ffffff" transform="translate(${x} ${y}) scale(${(size * amount).toFixed(2)})"/>`;

/** The two halves of a brain, centred on 100,100. */
function brain() {
  const half =
    `M99,58 C90,47 71,50 68,64 C54,64 47,78 54,89 C43,97 45,115 57,119 C55,133 68,144 81,139 C85,149 96,148 99,141 Z`;
  const folds =
    `<path d="M68,66 Q80,66 82,78 M55,90 Q68,86 73,97 M58,118 Q66,109 78,113 M82,138 Q79,127 88,122 M99,92 Q88,92 86,102" fill="none" stroke="#f4668d" stroke-width="3.6" stroke-linecap="round"/>`;
  const side = `<path d="${half}" fill="#ffb3c5" stroke="#f4668d" stroke-width="4" stroke-linejoin="round"/>${folds}`;
  const brain =
    `<g stroke="#ffffff" stroke-width="11" stroke-linejoin="round"><path d="${half}" fill="#ffffff"/><path d="${half}" fill="#ffffff" transform="translate(200 0) scale(-1 1)"/></g>` +
    side +
    `<g transform="translate(200 0) scale(-1 1)">${side}</g>`;
  return brain;
}

const brainAt = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s}) translate(-100 -100)">${brain()}</g>`;

/** A brain that gives a small beat while an arrow climbs beside it. */
function sharpMind(t: number) {
  const beat = 1 + 0.05 * (sin(PI * ramp(t, 0.5, 1)) + sin(PI * ramp(t, 1, 1.5)));
  const rise = pop(t, 1.3, 0.5);
  const bob = t > 2 && t < 3.2 ? abs(sin((PI * (t - 2)) / 0.6)) : 0;
  const arrow =
    `<path d="M141,100 L164,125 H152 V154 Q152,158 148,158 H134 Q130,158 130,154 V125 H118 Z" fill="#f4527f" stroke="#ffffff" stroke-width="5" stroke-linejoin="round"/>`;
  return (
    scaleAt(brain(), beat, 100, 100) +
    (rise > 0 ? `<g transform="translate(0 ${(26 * (1 - rise) - 6 * bob).toFixed(1)})" opacity="${min(1, rise).toFixed(2)}">${arrow}</g>` : "") +
    twinkle(68, 76, 10, sin(PI * ramp(t, 2.2, 3)))
  );
}

const PINK = "#f4527f";

const move = (content: string, x: number, y: number) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${content}</g>`;
const turn = (content: string, angle: number, x: number, y: number) => `<g transform="rotate(${angle.toFixed(2)} ${x} ${y})">${content}</g>`;
const popAt = (content: string, t: number, start: number, x: number, y: number) => {
  const s = pop(t, start);
  return s > 0 ? scaleAt(content, s, x, y) : "";
};

/**
 * A check mark that draws itself. `d` is "Mx,y ldx,dy ldx,dy"; only the drawn part is written,
 * because react-native-svg has no pathLength to reveal a dashed line with.
 */
function tick(d: string, progress: number, color = PINK, width = 4) {
  if (progress <= 0) return "";
  const [x = 0, y = 0, ax = 0, ay = 0, bx = 0, by = 0] = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const first = Math.hypot(ax, ay);
  const drawn = min(1, progress) * (first + Math.hypot(bx, by));
  const one = min(1, drawn / first);
  const two = max(0, drawn - first) / Math.hypot(bx, by);
  const path =
    `M${x},${y} l${(ax * one).toFixed(2)},${(ay * one).toFixed(2)}` +
    (two > 0 ? ` l${(bx * two).toFixed(2)},${(by * two).toFixed(2)}` : "");
  return `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

const star = (x: number, y: number, r: number, fill = PINK, outline = "#ffffff", width = 3) => {
  const d = Array.from({ length: 10 }, (_, i) => {
    const a = ((i * 36 - 90) * PI) / 180;
    const radius = i % 2 ? r * 0.48 : r;
    return `${i ? "L" : "M"}${(x + radius * Math.cos(a)).toFixed(1)},${(y + radius * Math.sin(a)).toFixed(1)}`;
  }).join("");
  return `<path d="${d}Z" fill="${fill}" stroke="${outline}" stroke-width="${width}" stroke-linejoin="round"/>`;
};

/** A card fans out, gets checked, and a plus pops up. */
function cardCreator(t: number) {
  const open = ramp(t, 0.2, 1);
  const sheet = (inner: string) =>
    `<rect x="72" y="62" width="56" height="78" rx="9" fill="#fffafb" stroke="#f57a9c" stroke-width="5"/>${inner}`;
  const question = `<path d="M89,88 C89,74 112,74 112,89 C112,99 100,98 100,110" fill="none" stroke="${PINK}" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="124" r="4.5" fill="${PINK}"/>`;
  const plus = `<circle cx="150" cy="62" r="13" fill="#ffffff"/><path d="M150,55 V69 M143,62 H157" stroke="${PINK}" stroke-width="5" stroke-linecap="round"/>`;
  const cards = (
    turn(move(sheet(""), -22 * open, 4), -16 * open, 100, 140) +
    turn(move(sheet(tick("M86,100 l10,10 l18,-20", ramp(t, 1.1, 1.5), PINK, 6)), -5 * open, -2), -5 * open, 100, 140) +
    turn(move(sheet(question), 20 * open, 4), 9 * open, 100, 140)
  );
  return scaleAt(cards, 0.9, 100, 104) + popAt(plus, t, 1.6, 150, 62);
}

/** A checklist is ticked line by line while the pencil moves down with it. */
function enumerationExpert(t: number) {
  const rows = [70, 99, 128]
    .map(
      (y, i) =>
        `<rect x="66" y="${y - 10}" width="20" height="20" rx="4" fill="#ffd9e2"/>` +
        tick(`M70,${y} l5,6 l10,-12`, ramp(t, 0.4 + i * 0.6, 0.8 + i * 0.6)) +
        `<path d="M96,${y} H130" stroke="#f9a8bb" stroke-width="6" stroke-linecap="round"/>`,
    )
    .join("");
  const down = 29 * (ramp(t, 0.8, 1.1) + ramp(t, 1.4, 1.7)) - 58 * ramp(t, 2.6, 3.2);
  const scribble = t < 2.2 ? 2.5 * sin(t * 26) * sin(PI * ramp(t, 0.3, 2.2)) : 0;
  const pencil =
    `<g transform="rotate(42 146 104)"><rect x="138" y="70" width="17" height="54" rx="4" fill="#f4668d"/>` +
    `<rect x="138" y="78" width="17" height="6" fill="#ffffff"/><path d="M138,124 H155 L146.5,142 Z" fill="#ffe3cf"/>` +
    `<path d="M143,134 H150 L146.5,142 Z" fill="${PINK}"/></g>`;
  return (
    `<rect x="55" y="45" width="92" height="112" rx="10" fill="#e9829c" opacity="0.3"/>` +
    `<rect x="55" y="42" width="92" height="112" rx="10" fill="#fffafb"/>` +
    rows +
    move(pencil, scribble, -12 + down * 0.6)
  );
}

/** A checkered flag waves while the comeback arrow nudges forward. */
function finishLine(t: number) {
  const wave = (x: number) => 5 * sin((x - 70) / 15 - (t * 2 * PI * 2) / BADGE_DURATION);
  const lift = (x: number) => wave(x) * min(1, (x - 70) / 30);
  let cells = "";
  for (let col = 0; col < 5; col += 1) {
    for (let row = 0; row < 3; row += 1) {
      const x = 70 + col * 16;
      const y = 56 + row * 21;
      const fill = (col + row) % 2 ? "#fff4f7" : "#f76890";
      cells += `<path d="M${x},${y + lift(x)} Q${x + 8},${y + lift(x + 8)} ${x + 16},${y + lift(x + 16)} V${y + 21 + lift(x + 16)} Q${x + 8},${y + 21 + lift(x + 8)} ${x},${y + 21 + lift(x)} Z" fill="${fill}" stroke="${fill}" stroke-width="0.6"/>`;
    }
  }
  const pole = `<path d="M68,48 L57,160" stroke="#ffffff" stroke-width="9" stroke-linecap="round"/><circle cx="69" cy="46" r="8" fill="#ffffff"/>`;
  const nudge = 8 * sin(PI * ramp(t, 1.2, 1.9)) + 8 * sin(PI * ramp(t, 2.1, 2.8));
  const arrow = `<path d="M90,146 C104,162 122,160 132,151 L127,142 L156,142 L151,170 L143,162 C126,178 98,176 90,146 Z" fill="${PINK}" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>`;
  return scaleAt(cells + pole + move(arrow, nudge, -4), 0.92, 100, 92);
}

const calendarBase = (x: number, y: number, w: number, h: number, header: number) =>
  `<rect x="${x}" y="${y + 4}" width="${w}" height="${h}" rx="12" fill="#e9829c" opacity="0.35"/>` +
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#fffafb"/>` +
  `<path d="M${x},${y + header} V${y + 12} Q${x},${y} ${x + 12},${y} H${x + w - 12} Q${x + w},${y} ${x + w},${y + 12} V${y + header} Z" fill="#f76b92"/>` +
  [x + w * 0.25, x + w * 0.75]
    .map((cx) => `<rect x="${cx - 4}" y="${y - 10}" width="8" height="22" rx="4" fill="#ffffff" stroke="#f0809e" stroke-width="2"/>`)
    .join("");

/** Three study days in a row. */
function gettingIntoRhythm(t: number) {
  const days = [70, 100, 130]
    .map((x, i) => {
      const s = pop(t, 0.4 + i * 0.5);
      return (
        `<rect x="${x - 13}" y="112" width="26" height="28" rx="5" fill="#ffd9e2"/>` +
        (s > 0 ? scaleAt(check(x, 126, 8, PINK, 5.5), s, x, 126) : "")
      );
    })
    .join("");
  const hop = t > 2.1 && t < 2.9 ? abs(sin((PI * (t - 2.1)) / 0.4)) : 0;
  return move(calendarBase(46, 62, 108, 90, 34) + days, 0, -4 * hop);
}

const openBook = (y: number) =>
  `<path d="M37,${y + 16} L100,${y + 28} L163,${y + 16} L157,${y - 6} L43,${y - 6} Z" fill="#f4668d" stroke="#f4668d" stroke-width="6" stroke-linejoin="round"/>` +
  `<path d="M100,${y + 17} C86,${y + 4} 66,${y + 4} 46,${y + 10} L52,${y - 22} C70,${y - 30} 90,${y - 26} 100,${y - 14} C110,${y - 26} 130,${y - 30} 148,${y - 22} L154,${y + 10} C134,${y + 4} 114,${y + 4} 100,${y + 17} Z" fill="#fffaf8" stroke="#f6d8dc" stroke-width="2" stroke-linejoin="round"/>` +
  `<path d="M100,${y - 14} V${y + 17}" stroke="#efc9d0" stroke-width="2"/>`;

/** A sprout grows out of an open book. */
function growingKnowledge(t: number) {
  const grow = ramp(t, 0.3, 1.3);
  const leaf = (d: string, start: number, x: number, y: number) => popAt(`<path d="${d}" fill="#f76b92" stroke="#ee4f7c" stroke-width="2"/>`, t, start, x, y);
  const stem =
    grow > 0
      ? scaleAt(`<path d="M100,128 C101,108 97,92 100,76" fill="none" stroke="${PINK}" stroke-width="6" stroke-linecap="round"/>`, grow, 100, 128)
      : "";
  const sway = 3 * sin((t * 2 * PI) / BADGE_DURATION);
  const lines = `<path d="M62,118 q14,-4 28,3 M64,128 q14,-3 26,3 M138,118 q-14,-4 -28,3 M136,128 q-14,-3 -26,3" fill="none" stroke="#f3c6cf" stroke-width="3" stroke-linecap="round"/>`;
  return (
    openBook(138) +
    lines +
    turn(
      stem + leaf("M100,86 C82,90 62,78 62,56 C84,52 100,64 100,86 Z", 1, 100, 86) + leaf("M100,80 C98,56 116,42 140,46 C140,68 124,82 100,80 Z", 1.3, 100, 80),
      sway, 100, 128,
    )
  );
}

/** Mastery ring that fills to `share`, with a brain inside. */
function masteryRing(t: number, share: number, sparkle: boolean) {
  const filled = share * ramp(t, 0.3, 1.9);
  const arc =
    filled > 0
      ? `<circle cx="100" cy="100" r="60" fill="none" stroke="${PINK}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${(filled * 377).toFixed(1)} 377" transform="rotate(${share > 0.6 ? 0 : 90} 100 100)"/>`
      : "";
  return (
    `<circle cx="100" cy="100" r="60" fill="#ffe9ef" stroke="#fff7f9" stroke-width="13"/>` +
    arc +
    brainAt(100, 101, 0.68 * (1 + 0.06 * sin(PI * ramp(t, 1.9, 2.5)))) +
    (sparkle ? twinkle(124, 72, 13, sin(PI * ramp(t, 2, 3.2))) : "")
  );
}

/** Three subjects rise out of an open book. */
function littleExplorer(t: number) {
  const bob = (i: number) => 3 * sin((t * 2 * PI) / 1.8 + i * 2);
  const ruler = `<path d="M50,88 L70,46 L88,80 Z" fill="#f76b92" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/><path d="M63,76 L70,62 L76,73 Z" fill="#ffe3ea"/>`;
  const spin = (t * 360) / BADGE_DURATION;
  const atom = turn(
    [0, 60, 120]
      .map((a) => `<ellipse cx="103" cy="52" rx="22" ry="8.5" transform="rotate(${a + 90} 103 52)" fill="none" stroke="${PINK}" stroke-width="3"/>`)
      .join("") + `<circle cx="103" cy="30" r="3.5" fill="${PINK}"/><circle cx="122" cy="63" r="3.5" fill="${PINK}"/>`,
    spin, 103, 52,
  ) + `<circle cx="103" cy="52" r="5" fill="${PINK}"/>`;
  const leaf = `<path d="M128,84 C122,62 136,52 158,54 C160,74 148,86 128,84 Z" fill="#8fd27f" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/><path d="M128,84 L148,64" stroke="#4f9e55" stroke-width="3" stroke-linecap="round"/>`;
  return (
    openBook(130) +
    move(popAt(ruler, t, 0.3, 69, 70), 0, bob(0)) +
    move(popAt(atom, t, 0.7, 103, 52), 0, bob(1)) +
    move(popAt(leaf, t, 1.1, 142, 68), 0, bob(2))
  );
}

/** A glossy pearl with a light that sweeps across it. */
function perfectPearl(t: number) {
  const sweep = ramp(t, 0.6, 1.8);
  const beat = 1 + 0.05 * sin(PI * ramp(t, 1.6, 2.2));
  const pearl =
    `<defs><radialGradient id="abii-badge-pearl" cx="0.42" cy="0.32" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#ffe9ee"/><stop offset="1" stop-color="#f8b9c9"/></radialGradient>` +
    `<clipPath id="abii-badge-orb"><circle cx="98" cy="103" r="47"/></clipPath></defs>` +
    `<circle cx="98" cy="103" r="50" fill="url(#abii-badge-pearl)" stroke="#f57a9c" stroke-width="5"/>` +
    `<ellipse cx="80" cy="80" rx="15" ry="9" fill="#ffffff" transform="rotate(-35 80 80)"/><circle cx="68" cy="99" r="4" fill="#ffffff"/>` +
    (sweep > 0 && sweep < 1
      ? `<g clip-path="url(#abii-badge-orb)"><rect x="${(20 + 140 * sweep).toFixed(1)}" y="30" width="14" height="150" fill="#ffffff" opacity="0.75" transform="rotate(20 98 103)"/></g>`
      : "");
  const glint = `<path d="M140,48 Q143,66 160,70 Q143,74 140,92 Q137,74 120,70 Q137,66 140,48 Z" fill="${PINK}" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>`;
  const size = pop(t, 0.3) * (1 + 0.18 * sin(PI * ramp(t, 1.9, 2.6)));
  return scaleAt(pearl, beat, 98, 103) + (size > 0 ? scaleAt(glint, size, 140, 70) : "");
}

/** The first quiz sheet drops in and gets its big check. */
function quizRookie(t: number) {
  const drop = pop(t, 0.1, 0.55);
  const options = [78, 104]
    .map((y) => `<circle cx="78" cy="${y}" r="8" fill="none" stroke="#f799b0" stroke-width="4.5"/><path d="M95,${y} H128" stroke="#f9a8bb" stroke-width="6" stroke-linecap="round"/>`)
    .join("");
  const paper =
    `<rect x="54" y="48" width="94" height="116" rx="11" fill="#e9829c" opacity="0.3"/>` +
    `<rect x="54" y="45" width="94" height="116" rx="11" fill="#fffafb"/>` +
    options +
    tick("M82,132 l15,15 l32,-30", ramp(t, 0.9, 1.5), PINK, 11) +
    popAt(star(133, 62, 9, PINK, "#ffffff", 2), t, 1.7, 133, 62);
  return move(scaleAt(turn(paper, 7, 100, 105), 0.9, 100, 90), 0, -22 * (1 - drop));
}

/** A magnifying glass sweeps over a brain until the answer is found. */
function recallDetective(t: number) {
  const search = 1 - ramp(t, 1.7, 2.1);
  const angle = (t * 2 * PI) / 1.2;
  const dx = 7 * Math.cos(angle) * search * ramp(t, 0, 0.3);
  const dy = 6 * sin(angle) * search * ramp(t, 0, 0.3);
  const glass =
    `<path d="M70,125 L50,148" stroke="#f4668d" stroke-width="19" stroke-linecap="round"/>` +
    `<path d="M76,118 L68,128" stroke="#ffffff" stroke-width="9" stroke-linecap="round"/>` +
    `<circle cx="104" cy="90" r="45" fill="#fff5f7" stroke="#f76890" stroke-width="10"/>` +
    brainAt(104, 91, 0.55);
  const found = `<circle cx="144" cy="135" r="21" fill="#ffffff"/><circle cx="144" cy="135" r="15" fill="none" stroke="${PINK}" stroke-width="4.5"/>${tick("M137,135 l5,6 l10,-12", ramp(t, 2.2, 2.6))}`;
  return move(glass, dx + 5, dy - 4) + popAt(found, t, 2, 144, 135);
}

/** A big faceted star with a checked calendar in front of it. */
function studySuperstar(t: number) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = ((i * 36 - 90) * PI) / 180;
    const r = i % 2 ? 31 : 64;
    return [100 + r * Math.cos(a), 96 + r * Math.sin(a)];
  });
  const facets = points
    .map(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % 10];
      return `<path d="M100,96 L${x.toFixed(1)},${y.toFixed(1)} L${nx.toFixed(1)},${ny.toFixed(1)} Z" fill="${i % 2 ? "#f4527f" : "#fb7d9f"}"/>`;
    })
    .join("");
  const outline = `<path d="M${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}Z" fill="#ffffff" stroke="#ffffff" stroke-width="12" stroke-linejoin="round"/>`;
  const calendar =
    calendarBase(76, 112, 48, 46, 15) + tick("M90,142 l7,7 l15,-16", ramp(t, 1.5, 2), PINK, 6);
  const beat = pop(t, 0.2, 0.55) * (1 + 0.05 * sin(PI * ramp(t, 2.1, 2.7)));
  return (
    scaleAt(outline + facets + twinkle(84, 62, 11, sin(PI * ramp(t, 2.2, 3.1))), beat || 0.01, 100, 96) + popAt(calendar, t, 0.9, 100, 135)
  );
}

/** Abii's own paws holding something up, drawn in the mascot's 1254 units. */
function holdingAbii(t: number, prop: string, scale: number, top: number, hat = "") {
  const paws = turn(restArmL, -5, 455, 615) + turn(restArmR, 5, 797, 615);
  // The prop takes the resting paws' place in the idle pose, so the head stays in front of both.
  const otter = abiiFrame("idle", t % 3.2).replace(restArmL, "").replace(restArmR, () => move(prop + paws, 0, -40));
  const x = 100 - 630 * scale;
  return `<g transform="translate(${x.toFixed(1)} ${top}) scale(${scale})">${otter}${hat}</g>`;
}

const readingBook =
  `<path d="M448,700 L626,752 L804,700 L804,880 L626,938 L448,880 Z" fill="#f0577f" stroke="#f0577f" stroke-width="30" stroke-linejoin="round"/>` +
  `<path d="M468,676 C540,664 596,688 626,724 C656,688 712,664 784,676 L784,716 L626,764 L468,716 Z" fill="#fff8f6" stroke="#f3d3d8" stroke-width="7" stroke-linejoin="round"/>` +
  `<path d="M626,760 V934" stroke="#d63f69" stroke-width="20" stroke-linecap="round"/>`;

/** A graduation cap sitting on Abii's head, in the mascot's units. */
const gradCap = (swing: number) =>
  `<path d="M510,120 H750 V205 Q630,160 510,205 Z" fill="#e8527c"/>` +
  `<path d="M630,28 L870,108 L630,186 L390,108 Z" fill="#f4668d" stroke="#f4668d" stroke-width="22" stroke-linejoin="round"/>` +
  turn(`<path d="M630,106 L836,128 V238" fill="none" stroke="#ffffff" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="M814,224 H858 L868,296 H804 Z" fill="#e84d79"/>`, swing, 836, 128) +
  `<circle cx="630" cy="106" r="20" fill="#ffffff"/>`;

/** Abii in a cap, reading. */
function mastermindAbii(t: number) {
  const swing = 7 * sin((t * 2 * PI) / 1.8);
  const size = 1 + 0.35 * sin(PI * ramp(t, 1.2, 1.9)) + 0.35 * sin(PI * ramp(t, 2.3, 3));
  return holdingAbii(t, readingBook, 0.15, 34, gradCap(swing)) + scaleAt(star(146, 58, 11), size, 146, 58);
}

/** Five stars light up over a graduate. */
function ultimateScholar(t: number) {
  const stars = [[48, 82], [66, 52], [100, 38], [134, 52], [152, 82]]
    .map(([x, y], i) => popAt(star(x, y, i === 2 ? 15 : 12.5), t, 0.3 + i * 0.3, x, y))
    .join("");
  return holdingAbii(t, readingBook, 0.142, 46, gradCap(6 * sin((t * 2 * PI) / 1.8))) + stars;
}

/** Abii lifts a trophy under a month of checked days. */
function dedicatedOtter(t: number) {
  const trophy =
    `<path d="M500,668 C430,668 436,780 540,772 M752,668 C822,668 816,780 712,772" fill="none" stroke="#f0577f" stroke-width="28" stroke-linecap="round"/>` +
    `<path d="M512,636 H740 C740,760 702,822 626,822 C550,822 512,760 512,636 Z" fill="#f4668d"/>` +
    `<path d="M600,816 H652 V876 H600 Z" fill="#f4668d"/><rect x="548" y="868" width="156" height="50" rx="14" fill="#e0436e"/>` +
    `<path d="M626,676 L645,716 L689,721 L657,750 L666,793 L626,771 L586,793 L595,750 L563,721 L607,716 Z" fill="#ffffff"/>`;
  const days = Array.from({ length: 7 }, (_, i) => {
    const a = ((i - 3) * 19 - 90) * (PI / 180);
    const x = 100 + 64 * Math.cos(a);
    const y = 104 + 64 * Math.sin(a);
    const day =
      `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" rx="4" fill="#fffafb" stroke="#f57a9c" stroke-width="1.5"/>` +
      `<path d="M${x - 9},${y - 3} v-2 q0,-4 4,-4 h10 q4,0 4,4 v2 z" fill="#f76b92"/>` +
      tick(`M${x - 4},${y + 3} l3,3 l6,-6`, ramp(t, 0.3 + i * 0.22, 0.55 + i * 0.22), PINK, 2.6);
    return turn(day, (i - 3) * 19, x, y);
  }).join("");
  const cheer = sin(PI * ramp(t, 2, 3.2));
  const accents =
    cheer > 0.05
      ? `<path d="M42,106 l12,6 M40,126 h13 M158,106 l-12,6 M160,126 h-13" stroke="${PINK}" stroke-width="4" stroke-linecap="round" opacity="${cheer.toFixed(2)}"/>`
      : "";
  return holdingAbii(t, trophy, 0.146, 42) + days + accents;
}

const MOTIFS: Record<BadgeId, (t: number) => string> = {
  "hello-abii": helloAbii,
  "card-creator": cardCreator,
  "quiz-rookie": quizRookie,
  "little-explorer": littleExplorer,
  "getting-into-rhythm": gettingIntoRhythm,
  "weekly-wonder": weeklyWonder,
  "dedicated-otter": dedicatedOtter,
  "study-superstar": studySuperstar,
  "sharp-mind": sharpMind,
  "perfect-pearl": perfectPearl,
  "recall-detective": recallDetective,
  "enumeration-expert": enumerationExpert,
  "finish-line": finishLine,
  "growing-knowledge": growingKnowledge,
  "halfway-genius": (t) => masteryRing(t, 0.5, false),
  "memory-pro": (t) => masteryRing(t, 0.75, true),
  "mastermind-abii": mastermindAbii,
  "ultimate-scholar": ultimateScholar,
};

const MEDAL_TONES: Record<BadgeRarity, { light: string; main: string; dark: string }> = {
  common: { light: "#ffd9e2", main: "#fdc0ce", dark: "#f9a8ba" },
  uncommon: { light: "#ffd0dc", main: "#fbadc0", dark: "#f68ca6" },
  rare: { light: "#ffc2d1", main: "#f98da8", dark: "#f26488" },
  legendary: { light: "#ffb6c8", main: "#f87598", dark: "#e9446f" },
};

const MEDAL_ICONS: Record<BadgeRarity, (t: number) => string> = {
  common: (t) => popAt(star(100, 114, 25, "#ffffff", "#f9a8ba", 2), t, 0.3, 100, 114),
  uncommon: (t) =>
    popAt(star(90, 122, 19, "#ffffff", "#f68ca6", 2), t, 0.3, 90, 122) + popAt(star(115, 101, 13, "#ffffff", "#f68ca6", 2), t, 0.8, 115, 101),
  rare: (t) =>
    popAt(
      `<path d="M72,107 L86,93 H114 L128,107 L100,140 Z" fill="#f4527f"/><path d="M86,93 L94,107 L100,93 L106,107 L114,93 M72,107 H128 M94,107 L100,140 L106,107" fill="none" stroke="#ffb3c5" stroke-width="2.5" stroke-linejoin="round"/>` +
        `<path d="M94,107 L100,93 L106,107 Z" fill="#ffd9e2"/>`,
      t, 0.3, 100, 114,
    ) + twinkle(84, 100, 9, sin(PI * ramp(t, 1.4, 2.4))),
  legendary: (t) =>
    popAt(
      `<path d="M74,132 L71,100 L87,112 L100,92 L113,112 L129,100 L126,132 Z" fill="#f4527f" stroke="#f4527f" stroke-width="3" stroke-linejoin="round"/>` +
        `<rect x="74" y="135" width="52" height="7" rx="3.5" fill="#f4527f"/>` +
        `<circle cx="71" cy="97" r="5" fill="#f4527f"/><circle cx="100" cy="89" r="5" fill="#f4527f"/><circle cx="129" cy="97" r="5" fill="#f4527f"/>` +
        star(100, 119, 9, "#ffffff", "#ffffff", 1),
      t, 0.3, 100, 115,
    ) + twinkle(127, 92, 10, sin(PI * ramp(t, 1.4, 2.4))),
};

/** A rarity medal: ribbon, bar, eight point rosette and its sign. */
function medalFrame(rarity: BadgeRarity, t: number) {
  const tone = MEDAL_TONES[rarity];
  const points = Array.from({ length: 16 }, (_, i) => {
    const a = ((i * 22.5 - 90) * PI) / 180;
    const r = i % 2 ? 56 : 72;
    return [100 + r * Math.cos(a), 116 + r * Math.sin(a)];
  });
  const rosette = points
    .map(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % 16];
      return `<path d="M100,116 L${x.toFixed(1)},${y.toFixed(1)} L${nx.toFixed(1)},${ny.toFixed(1)} Z" fill="${i % 2 ? tone.main : tone.dark}"/>`;
    })
    .join("");
  const swing = 2.5 * sin((t * 2 * PI) / BADGE_DURATION);
  const shine = ramp(t, 1.6, 2.6);
  return (
    `<defs><clipPath id="abii-badge-medal"><circle cx="100" cy="116" r="54"/></clipPath></defs>` +
    `<path d="M58,24 H142 V66 L100,86 L58,66 Z" fill="${tone.main}"/><path d="M82,24 H118 V78 L100,86 L82,78 Z" fill="${tone.dark}"/>` +
    `<path d="M80,24 V76 M120,24 V76" stroke="#ffffff" stroke-width="6"/>` +
    `<rect x="46" y="12" width="108" height="14" rx="7" fill="${tone.main}" stroke="${tone.dark}" stroke-width="2"/>` +
    turn(
      rosette +
        `<circle cx="100" cy="116" r="54" fill="${tone.main}" stroke="${tone.light}" stroke-width="4"/>` +
        `<circle cx="100" cy="116" r="42" fill="#ffe9ee" stroke="${tone.dark}" stroke-width="3"/>` +
        MEDAL_ICONS[rarity](t) +
        (shine > 0 && shine < 1
          ? `<g clip-path="url(#abii-badge-medal)"><rect x="${(20 + 150 * shine).toFixed(1)}" y="40" width="12" height="160" fill="#ffffff" opacity="0.6" transform="rotate(22 100 116)"/></g>`
          : ""),
      swing, 100, 40,
    )
  );
}

/** The whole badge at `t` seconds, as the markup inside a `0 0 200 200` svg. */
export function badgeFrame(id: VectorBadgeId, t: number) {
  if (id.startsWith("medal-")) return medalFrame(id.slice(6) as BadgeRarity, t);
  const badge = id as BadgeId;
  return frame(TONES[badge], MOTIFS[badge](t));
}
