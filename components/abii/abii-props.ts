// Props for the Subjects and Review heroes, matching the hero mascot images:
// a closed pink book and a plain pink card. Soft shading, no dark outline.
// They are drawn behind the resting arms, so Abii's own paws hold them.

const shade = (id: string, from: string, to: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

/** A closed hardcover, leaning slightly, with its spine on the left and pages showing. */
export const book =
  `<defs>${shade("abii-cover", "#f9c3cf", "#ee9fb1")}</defs>` +
  `<g transform="rotate(7 626 738)">` +
  // back cover, page block, then front cover
  `<rect x="512" y="580" width="248" height="300" rx="22" fill="#e48fa2"/>` +
  `<path d="M522,590 H744 Q752,590 752,600 V858 Q752,868 742,868 H522 Z" fill="#fbf3ea"/>` +
  `<path d="M742,612 V856 M735,612 V856" fill="none" stroke="#e6d6c8" stroke-width="2.5"/>` +
  `<rect x="496" y="600" width="238" height="290" rx="22" fill="url(#abii-cover)"/>` +
  `<path d="M536,604 V886" fill="none" stroke="#e18ea1" stroke-width="7" stroke-linecap="round"/>` +
  `<path d="M545,604 V886" fill="none" stroke="#fbd3dc" stroke-width="4" stroke-linecap="round"/>` +
  `<path d="M560,614 H712" fill="none" stroke="#fde0e6" stroke-width="6" stroke-linecap="round" opacity="0.8"/>` +
  "</g>";

/** A blank flashcard with a thin lit edge. */
export const card =
  `<defs>${shade("abii-card", "#ffeaef", "#f9cfd9")}</defs>` +
  `<g transform="rotate(8 628 728)">` +
  `<rect x="486" y="618" width="284" height="234" rx="30" fill="#e9a7b6"/>` +
  `<rect x="486" y="610" width="284" height="234" rx="30" fill="url(#abii-card)"/>` +
  `<path d="M498,648 Q498,621 526,621 H730" fill="none" stroke="#fff6f8" stroke-width="6" stroke-linecap="round"/>` +
  "</g>";
