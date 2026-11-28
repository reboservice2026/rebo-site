// Procedurally drawn "catalogue cards" for the resource preview (no image files needed).
// Each card is 1600x1000 (16:10) and is used as a texture by the distortion shader, which
// letterboxes it with CARD_PAPER so the whole card is always visible at its own ratio.
// Style: flat, matte print look (paper ground, muted colour plate, ink line drawing). No glow.

export const CARD_W = 1600;
export const CARD_H = 1000;
export const CARD_PAPER = '#e7e3d9';

const INK = '#1b1a18';
const MUTE = 'rgba(27,26,24,0.56)';
const HAIR = 'rgba(27,26,24,0.18)';
const CREAM = '#f6f3ec';
const SHADE = '#d9d2c3';
const SHADE_2 = '#c9c0ad';
const KRAFT = '#d3c3a2';

const SPECS = [
  // muted plates in the NTUT palette (school blue, school green, logo gray, light steel blue)
  {
    en: 'Venues', zh: '場地', accent: '#5f9d79', deep: '#245a3d', icon: 'court', shadow: null,
    rows: [['包含', '籃球場、羽球場、排球場等'], ['常見出借方', '體育室']],
  },
  { en: 'Sound', zh: '音響設備', cat: '活動音響', lender: '學生會 · 科辦', accent: '#5b68a8', deep: '#26306f', icon: 'speaker', shadow: [0, 170] },
  { en: 'Tables', zh: '活動桌椅', cat: '場佈器材', lender: '各系學會', accent: '#a4a5a8', deep: '#4f5054', icon: 'table', shadow: [30, 340] },
  { en: 'Books', zh: '專業書籍', cat: '課本 · 參考書', lender: '師生閒置', accent: '#86a0c4', deep: '#33507a', icon: 'books', shadow: [0, 310] },
];

// layout (card pixels). Top-centre stays clear for the tabs, bottom-left for the label chip.
const L = 88;
const R = 640;
const PLATE = { x: 712, y: 120, w: 800, h: 760, r: 14 };

export async function drawResourceTextures() {
  try {
    await document.fonts.ready;
    const zh = SPECS.map((s) => s.zh + rowsOf(s).flat().join('')).join('');
    await Promise.all([
      document.fonts.load('700 160px "Inter Tight"', SPECS.map((s) => s.en).join('')),
      document.fonts.load('500 58px "Noto Sans TC"', zh),
      document.fonts.load('400 22px "Noto Sans TC"', zh),
      document.fonts.load('400 20px "JetBrains Mono"', 'RE·BO/ RESOURCE INDEX FIG.0123456789—'),
      document.fonts.load('500 22px "JetBrains Mono"', 'RESOURCE—0123456789'),
    ]);
  } catch (_) {
    /* fall back to system fonts */
  }
  return SPECS.map((spec, i) => drawCard(spec, i));
}

function drawCard(spec, index) {
  const c = document.createElement('canvas');
  c.width = CARD_W;
  c.height = CARD_H;
  const g = c.getContext('2d');
  const n = String(index + 1).padStart(2, '0');
  g.textBaseline = 'alphabetic';

  // paper ground
  g.fillStyle = CARD_PAPER;
  g.fillRect(0, 0, CARD_W, CARD_H);

  // ── colour plate (the "product shot" backdrop) ──
  roundRect(g, PLATE.x, PLATE.y, PLATE.w, PLATE.h, PLATE.r);
  g.fillStyle = spec.accent;
  g.fill();
  const floorY = PLATE.y + Math.round(PLATE.h * 0.72);
  g.save();
  roundRect(g, PLATE.x, PLATE.y, PLATE.w, PLATE.h, PLATE.r);
  g.clip();
  g.fillStyle = 'rgba(0,0,0,0.07)';
  g.fillRect(PLATE.x, floorY, PLATE.w, PLATE.y + PLATE.h - floorY);
  g.restore();

  g.save();
  g.translate(PLATE.x + PLATE.w / 2, floorY);
  if (spec.shadow) {
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.beginPath();
    g.ellipse(spec.shadow[0], 0, spec.shadow[1], 20, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.lineJoin = 'round';
  g.lineCap = 'round';
  DRAW[spec.icon](g, spec);
  g.restore();

  g.font = '400 20px "JetBrains Mono", monospace';
  g.fillStyle = 'rgba(27,26,24,0.62)';
  g.textAlign = 'left';
  g.fillText(`FIG. ${n}`, PLATE.x + 28, PLATE.y + PLATE.h - 28);
  g.textAlign = 'right';
  g.fillText('RE·BO', PLATE.x + PLATE.w - 28, PLATE.y + PLATE.h - 28);

  // ── left column: index, name, spec rows ──
  g.textAlign = 'left';
  g.font = '400 20px "JetBrains Mono", monospace';
  g.fillStyle = MUTE;
  g.fillText('RE·BO / RESOURCE INDEX', L, 152);
  hair(g, L, R, 176);

  g.font = '500 22px "JetBrains Mono", monospace';
  g.fillStyle = spec.deep;
  g.fillText(`RESOURCE — ${n}`, L, 446);

  fitText(g, spec.en, R - L, '700', '"Inter Tight", "Noto Sans TC", sans-serif', 168);
  g.fillStyle = INK;
  g.fillText(spec.en, L - 6, 600);
  setTracking(g, 0);

  g.font = '500 58px "Noto Sans TC", "Inter Tight", sans-serif';
  g.fillStyle = INK;
  g.fillText(spec.zh, L, 680);

  const [r1, r2] = rowsOf(spec);
  row(g, r1[0], r1[1], 785);
  row(g, r2[0], r2[1], 855);
  hair(g, L, R, 740);
  hair(g, L, R, 810);
  hair(g, L, R, 880);

  return c;
}

// the two spec rows under the name: custom ones (e.g. the venues list) or category + usual lender
function rowsOf(spec) {
  return spec.rows ?? [['類別', spec.cat], ['常見出借方', spec.lender]];
}

function row(g, label, value, y) {
  g.textAlign = 'left';
  g.font = '400 22px "Noto Sans TC", sans-serif';
  g.fillStyle = MUTE;
  g.fillText(label, L, y);
  g.textAlign = 'right';
  g.font = '500 24px "Noto Sans TC", sans-serif';
  g.fillStyle = INK;
  g.fillText(value, R, y);
  g.textAlign = 'left';
}

function hair(g, x1, x2, y) {
  g.fillStyle = HAIR;
  g.fillRect(x1, y, x2 - x1, 2);
}

function setTracking(g, px) {
  if ('letterSpacing' in g) g.letterSpacing = `${px}px`;
}

function fitText(g, text, max, weight, family, start) {
  let size = start;
  for (; size > 48; size -= 4) {
    g.font = `${weight} ${size}px ${family}`;
    setTracking(g, -size * 0.035);
    if (g.measureText(text).width <= max) break;
  }
  return size;
}

/* ───────── drawing helpers (origin = floor centre, up is −y) ───────── */
function path(g, pts) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
}
function poly(g, pts, fill, lw = 6) {
  path(g, pts);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (lw) {
    g.lineWidth = lw;
    g.strokeStyle = INK;
    g.stroke();
  }
}
function box(g, x, y, w, h, r, fill, lw = 6) {
  roundRect(g, x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (lw) {
    g.lineWidth = lw;
    g.strokeStyle = INK;
    g.stroke();
  }
}
function line(g, x1, y1, x2, y2, lw = 6, color = INK) {
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.lineWidth = lw;
  g.strokeStyle = color;
  g.stroke();
}
function dot(g, x, y, r, fill) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}

const DRAW = {
  court(g, s) {
    // a sports court seen from the front and above, with a net across the middle and a ball
    // inner boundary at depth t (0 = back line, 1 = front line)
    const at = (t) => ({ y: -310 + t * 400, hw: 188 + t * 124 });
    poly(g, [-210, -330, 210, -330, 340, 110, -340, 110], s.deep);
    const b0 = at(0);
    const b1 = at(1);
    path(g, [-b0.hw, b0.y, b0.hw, b0.y, b1.hw, b1.y, -b1.hw, b1.y]);
    g.lineWidth = 4;
    g.strokeStyle = CREAM;
    g.stroke();
    const across = (t) => {
      const a = at(t);
      line(g, -a.hw, a.y, a.hw, a.y, 4, CREAM);
    };
    across(0.22);
    across(0.5);
    across(0.78);
    line(g, 0, b0.y, 0, at(0.22).y, 3, CREAM);
    line(g, 0, at(0.78).y, 0, b1.y, 3, CREAM);

    // net on the centre line: mesh, top tape, posts
    const n = at(0.5);
    const px = 282;
    const top = n.y - 120;
    const bot = n.y - 62;
    for (let x = -px + 18; x < px; x += 18) line(g, x, top, x, bot, 1.5, 'rgba(27,26,24,0.5)');
    for (let y = top + 13; y < bot; y += 13) line(g, -px, y, px, y, 1.5, 'rgba(27,26,24,0.5)');
    line(g, -px, bot, px, bot, 3);
    box(g, -px, top - 6, px * 2, 12, 2, CREAM, 4);
    line(g, -px, n.y + 4, -px, top - 16, 8);
    line(g, px, n.y + 4, px, top - 16, 8);

    // ball resting on the court
    const cx = 190;
    const cy = 46;
    const r = 30;
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath();
    g.ellipse(cx + 6, cy + r, r * 1.05, 7, 0, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fillStyle = CREAM;
    g.fill();
    g.clip();
    g.lineWidth = 3;
    g.strokeStyle = INK;
    [[cx - 44, cy - 10, 40], [cx + 26, cy - 44, 44], [cx + 20, cy + 40, 38]].forEach(([x, y, rr]) => {
      g.beginPath();
      g.arc(x, y, rr, 0, Math.PI * 2);
      g.stroke();
    });
    g.restore();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.lineWidth = 5;
    g.strokeStyle = INK;
    g.stroke();
  },

  speaker(g, s) {
    // tripod stand
    line(g, 0, -132, -128, 0, 6);
    line(g, 0, -132, 128, 0, 6);
    line(g, 0, -132, 6, 6, 6);
    line(g, 0, -132, 0, -196, 9);
    box(g, -17, -214, 34, 24, 4, INK, 0);
    // cabinet: top + side, then the front
    poly(g, [-95, -412, -55, -428, 115, -428, 75, -412], '#ece7dc');
    poly(g, [75, -412, 115, -428, 115, -214, 75, -198], SHADE);
    box(g, -95, -412, 170, 214, 8, CREAM);
    // horn + woofer
    box(g, -64, -388, 108, 42, 6, INK, 0);
    box(g, -50, -379, 80, 24, 4, '#3b3935', 0);
    dot(g, -10, -272, 58, INK);
    g.beginPath();
    g.arc(-10, -272, 42, 0, Math.PI * 2);
    g.lineWidth = 3;
    g.strokeStyle = '#5a5751';
    g.stroke();
    dot(g, -10, -272, 16, SHADE);
    dot(g, 54, -218, 5, s.deep);
  },

  table(g, s) {
    // folding table: back legs, slab, front legs
    line(g, -262, -236, -268, -42, 6);
    line(g, 100, -236, 104, -42, 6);
    poly(g, [-300, -250, 120, -250, 200, -206, -220, -206], CREAM);
    poly(g, [120, -250, 200, -206, 200, -184, 120, -228], SHADE_2);
    poly(g, [-220, -206, 200, -206, 200, -184, -220, -184], SHADE);
    line(g, -200, -184, -206, 0, 7);
    line(g, 182, -184, 188, 0, 7);
    // chair: back posts + backrest, rear legs, seat, front legs
    line(g, 226, -144, 226, -22, 6);
    line(g, 326, -144, 326, -22, 6);
    line(g, 226, -144, 226, -312, 6);
    line(g, 326, -144, 326, -312, 6);
    poly(g, [226, -306, 326, -306, 326, -236, 226, -236], s.deep);
    poly(g, [226, -144, 326, -144, 366, -122, 266, -122], CREAM);
    poly(g, [266, -122, 366, -122, 366, -108, 266, -108], SHADE);
    line(g, 270, -108, 270, 0, 6);
    line(g, 362, -108, 362, 0, 6);
  },

  books(g, s) {
    // lying stack: cover colour with the page block showing on the fore-edge
    const flat = (x, y, w, h, cover) => {
      box(g, x, y, w, h, 6, cover);
      g.fillStyle = CREAM;
      g.fillRect(x + 14, y + 11, w - 17, h - 22);
      line(g, x + 22, y + h * 0.42, x + w - 8, y + h * 0.42, 2, SHADE_2);
      line(g, x + 22, y + h * 0.62, x + w - 8, y + h * 0.62, 2, SHADE_2);
    };
    flat(-292, -66, 336, 66, s.deep);
    flat(-262, -124, 292, 58, INK);
    flat(-280, -172, 270, 48, KRAFT);
    // upright books with spine bands
    const up = (x, h, w, cover, band) => {
      box(g, x, -h, w, h, 5, cover);
      line(g, x + 6, -h + 40, x + w - 6, -h + 40, 5, band);
      line(g, x + 6, -44, x + w - 6, -44, 5, band);
      g.fillStyle = band;
      g.fillRect(x + w / 2 - 9, -h + 74, 18, Math.min(90, h * 0.28));
    };
    up(76, 330, 62, INK, CREAM);
    up(138, 298, 56, KRAFT, s.deep);
    up(194, 348, 68, s.deep, CREAM);
  },
};

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
