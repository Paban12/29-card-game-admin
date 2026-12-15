import { useId } from 'react';

/**
 * Store artwork drawn as inline SVG (no image files). The premium card-back drawings are copied from the player app
 * (player-app/src/utils/cardArt.js) and the simple patterns mirror its gradient patterns, so the admin previews look
 * like what players see. Colours come from the catalog config and are validated before they reach the markup.
 */
const HEX = /^#[0-9a-f]{3,8}$/i;
const color = (c, fallback) => (typeof c === 'string' && HEX.test(c) ? c : fallback);

const frame = (g) => `<rect x="4" y="4" width="92" height="132" rx="8" fill="none" stroke="${g}" stroke-width="2.5"/><rect x="9" y="9" width="82" height="122" rx="5" fill="none" stroke="${g}" stroke-opacity=".5" stroke-width="1"/>`;
const wrap = (a, b, body, u) => `<defs><linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset=".5" stop-color="#fde68a"/><stop offset="1" stop-color="${b}"/></linearGradient><radialGradient id="${u}r" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="${b}" stop-opacity=".45"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient></defs><rect width="100" height="140" fill="${a}"/><rect width="100" height="140" fill="url(#${u}r)"/>${body.replace(/url\(#(g|k1)\)/g, `url(#${u}$1)`).replace(/id="k1"/g, `id="${u}k1"`)}`;

/** Collection 2 backs: body markup only (frame + art), shared look with the admin app (admin-app/src/components/store/cosmeticArt.jsx). Ids k1/k2 are gradients. */
const gearPath = (cx, cy, r, n) => {
  const P = (rad, a) => `${(cx + rad * Math.cos(a)).toFixed(1)} ${(cy + rad * Math.sin(a)).toFixed(1)}`;
  const w = (2 * Math.PI) / n;
  let d = '';
  for (let i = 0; i < n; i += 1) {
    const a = i * w;
    d += `${i ? 'L' : 'M'}${P(r * 0.8, a - 0.36 * w)}L${P(r, a - 0.2 * w)}L${P(r, a + 0.2 * w)}L${P(r * 0.8, a + 0.36 * w)}`;
  }
  return `${d}Z`;
};
const seal = (b, y = 70) => `<circle cx="50" cy="${y}" r="12" fill="url(#g)" stroke="#6b4500" stroke-width="1.2"/><text x="50" y="${y + 4.6}" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="13" fill="#2a1a02">29</text>`;
const BACK_BODIES = {
  'lava-flow': (b) => `${frame(b)}<g fill="none" stroke="${b}" stroke-linecap="round" stroke-linejoin="round"><path d="M10 28l18 10-6 16 20 8-8 20 22 6-4 22 16 10" stroke-width="2.6"/><path d="M92 20l-14 14 8 14-18 10 10 16-14 14" stroke-width="2.2"/><path d="M10 112l16-8 10 12 18-6" stroke-width="1.6" opacity=".8"/><path d="M60 40l14 8 14-4" stroke-width="1.4" opacity=".7"/></g><g fill="${b}" opacity=".7"><circle cx="20" cy="70" r="1.6"/><circle cx="80" cy="96" r="1.8"/><circle cx="74" cy="60" r="1.2"/><circle cx="30" cy="94" r="1.2"/></g>${seal(b)}`,
  'steampunk-gears': (b) => `${frame(b)}<g fill="${b}" fill-opacity=".22" stroke="${b}" stroke-width="1.6" stroke-linejoin="round"><path d="${gearPath(50, 70, 30, 14)}"/><path d="${gearPath(24, 30, 14, 9)}"/><path d="${gearPath(78, 112, 15, 9)}"/><path d="${gearPath(80, 28, 10, 7)}"/></g><circle cx="50" cy="70" r="20" fill="none" stroke="${b}" stroke-opacity=".6" stroke-dasharray="2 3"/>${seal(b)}<g fill="${b}"><circle cx="24" cy="30" r="2.2"/><circle cx="78" cy="112" r="2.4"/><circle cx="80" cy="28" r="1.8"/></g>`,
  'crystal-rose': (b) => `${frame(b)}<g stroke="${b}" stroke-width="1.5" stroke-linejoin="round">${Array.from({ length: 8 }, (_, i) => `<path d="M50 70L42 46L50 30L58 46Z" fill="${b}" fill-opacity="${i % 2 ? 0.18 : 0.32}" transform="rotate(${i * 45} 50 70)"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<path d="M50 70L45 56L50 48L55 56Z" fill="url(#g)" fill-opacity=".75" transform="rotate(${i * 45 + 22.5} 50 70)"/>`).join('')}</g><path d="M14 118c14-6 22 2 36-4s24-2 36 4" fill="none" stroke="${b}" stroke-width="2"/><path d="M20 24l4 6 6-4M80 24l-4 6-6-4" fill="none" stroke="${b}" stroke-width="1.6"/>${seal(b)}`,
  aurora: (b) => `<defs><linearGradient id="k1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${b}" stop-opacity="0"/><stop offset=".5" stop-color="${b}" stop-opacity=".75"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></linearGradient></defs>${frame(b)}<path d="M-5 30C20 8 40 52 60 28S90 6 105 24V70C85 50 70 84 50 62S18 44-5 66Z" fill="url(#k1)"/><path d="M-5 56C20 36 42 80 62 54S92 36 105 52V92C85 76 70 104 50 86S18 74-5 90Z" fill="url(#k1)" opacity=".6"/><path d="M0 140V112l18-16 14 10 20-24 18 20 12-8 18 14v32z" fill="#02070f" stroke="${b}" stroke-opacity=".7"/><g fill="${b}"><circle cx="16" cy="18" r="1.2"/><circle cx="70" cy="14" r="1"/><circle cx="88" cy="40" r="1.3"/><circle cx="34" cy="40" r="1"/></g>${seal(b, 118)}`,
  panther: (b) => `${frame(b)}<g stroke="${b}" stroke-width="1.2" stroke-opacity=".35"><path d="M0 20h100M0 120h100"/></g><path d="M28 60L24 32l16 12q10-5 20 0l16-12-4 28q4 26-22 40Q24 86 28 60z" fill="#000" stroke="${b}" stroke-width="2.6" stroke-linejoin="round"/><path d="M36 64q6-6 12 0q-6 5-12 0zM52 64q6-6 12 0q-6 5-12 0z" fill="url(#g)"/><path d="M42 64v0M58 64v0" stroke="#000" stroke-width="2.4"/><path d="M45 78h10l-5 6z" fill="${b}"/><path d="M50 84v6M38 82l-14 2M38 86l-14 6M62 82l14 2M62 86l14 6" stroke="${b}" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M34 40l4 8M66 40l-4 8" stroke="${b}" stroke-width="1.4"/><path d="M40 112l10-6 10 6" fill="none" stroke="${b}" stroke-width="2" stroke-linecap="round"/>`,
  'samurai-sun': (b) => `${frame(b)}<g stroke="${b}" stroke-width="1.6" stroke-opacity=".7">${Array.from({ length: 24 }, (_, i) => `<path d="M50 62L${(50 + 60 * Math.cos((i * Math.PI) / 12)).toFixed(1)} ${(62 + 60 * Math.sin((i * Math.PI) / 12)).toFixed(1)}"/>`).join('')}</g><circle cx="50" cy="62" r="26" fill="url(#g)" stroke="#6b4500" stroke-width="1.6"/><path d="M18 126q32-44 64 0z" fill="#12030a" stroke="${b}" stroke-width="2"/><path d="M34 96q16-34 32 0q-16-10-32 0z" fill="${b}" stroke="#6b4500" stroke-width="1"/><path d="M50 84v18M40 108h20" stroke="${b}" stroke-width="2" stroke-linecap="round"/><text x="50" y="68" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="15" fill="#3a0606">29</text>`,
};

/** Premium backs (copied from the player app). `url(#g)` is rewritten to a per-instance gradient id by wrap(). */
const PREMIUM = {
  'royal-dragon': (b) => `${frame(b)}<path d="M50 28c-14 0-22 10-18 22 3 9 14 10 14 18 0 7-8 9-8 16 0 8 10 12 18 8 11-5 6-17-1-21-6-4-3-10 3-13 10-6 8-26-8-30z" fill="none" stroke="url(#g)" stroke-width="4" stroke-linecap="round"/><circle cx="43" cy="36" r="2.6" fill="${b}"/><path d="M36 30l-8-8 11 3M58 32l9-8-4 11" fill="${b}"/><path d="M22 118c12-8 20 2 28-6s16-2 28 6" fill="none" stroke="${b}" stroke-width="2"/>`,
  samurai: (b) => `${frame(b)}<g stroke="${b}" stroke-opacity=".28" stroke-width=".8"><path d="M0 35h100M0 70h100M0 105h100M25 0v140M50 0v140M75 0v140"/></g><path d="M26 74c0-22 10-34 24-34s24 12 24 34c-8 6-16 8-24 8s-16-2-24-8z" fill="none" stroke="${b}" stroke-width="3.5"/><path d="M50 40l-12-18 12 8 12-8z" fill="${b}"/><path d="M34 70h32M38 62l24 0" stroke="#22d3ee" stroke-width="3" stroke-linecap="round"/><path d="M30 98l40 16M70 98L30 114" stroke="${b}" stroke-width="2" opacity=".8"/>`,
  'ice-diamond': (b) => `${frame(b)}<path d="M50 24l26 28-26 62-26-62z" fill="${b}" fill-opacity=".22" stroke="${b}" stroke-width="3"/><path d="M24 52h52M38 52l12 62 12-62M50 24l-12 28M50 24l12 28" fill="none" stroke="${b}" stroke-opacity=".8" stroke-width="1.6"/><g fill="${b}"><circle cx="20" cy="30" r="1.6"/><circle cx="80" cy="40" r="1.2"/><circle cx="22" cy="110" r="1.4"/><circle cx="78" cy="108" r="1.8"/></g>`,
  'golden-crown': (b) => `${frame(b)}<path d="M24 92l-4-40 18 16 12-26 12 26 18-16-4 40z" fill="url(#g)" stroke="#8a5a00" stroke-width="1.5" stroke-linejoin="round"/><rect x="24" y="92" width="52" height="9" rx="2" fill="url(#g)" stroke="#8a5a00" stroke-width="1.5"/><g fill="#dc2626"><circle cx="50" cy="96.5" r="2.4"/></g><g fill="url(#g)"><circle cx="20" cy="50" r="3.2"/><circle cx="50" cy="38" r="3.4"/><circle cx="80" cy="50" r="3.2"/></g><path d="M30 118h40" stroke="${b}" stroke-width="2" stroke-linecap="round"/>`,
  galaxy: (b) => `${frame(b)}<g fill="none" stroke="${b}" stroke-linecap="round"><path d="M50 70c0-8 10-8 10 0s-16 10-16 0 24-18 28 0-30 26-36 0 38-36 44 0" stroke-width="2.4"/><path d="M50 70c0-14 18-14 18 0" stroke-width="1" opacity=".6"/></g><circle cx="50" cy="70" r="5" fill="url(#g)"/><g fill="#fde68a"><circle cx="18" cy="24" r="1.2"/><circle cx="80" cy="30" r="1.6"/><circle cx="26" cy="112" r="1.5"/><circle cx="76" cy="118" r="1.2"/><circle cx="84" cy="80" r="1"/><circle cx="14" cy="76" r="1"/></g>`,
  phoenix: (b) => `${frame(b)}<path d="M50 34c4 10 2 16-2 22 8-2 14-8 16-16 8 12 2 28-8 34 12-2 20-12 24-24 2 18-8 36-30 40-22-4-32-22-30-40 4 12 12 22 24 24-10-6-16-22-8-34 2 8 8 14 16 16-4-6-6-12-2-22z" fill="none" stroke="url(#g)" stroke-width="3" stroke-linejoin="round"/><path d="M34 112c6-10 10 0 16-8 6 8 10-2 16 8" fill="none" stroke="#f97316" stroke-width="2.4" stroke-linecap="round"/><circle cx="50" cy="52" r="2.4" fill="${b}"/>`,
};
Object.assign(PREMIUM, BACK_BODIES);
/** Simple patterns (the player app draws these with CSS gradients). */
const SIMPLE = {
  diamonds: (b, u) => `<defs><pattern id="${u}p" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h10M0 0v10" stroke="${b}" stroke-opacity=".45" stroke-width="1.2"/></pattern></defs><rect width="100" height="140" fill="url(#${u}p)"/>${frame(b)}`,
  waves: (b) => `<g fill="none" stroke="${b}" stroke-opacity=".5" stroke-width="1.4">${[18, 34, 50, 66, 82, 98, 114, 130].map((y) => `<path d="M0 ${y}q12.5-10 25 0t25 0t25 0t25 0"/>`).join('')}</g>${frame(b)}`,
  stripes: (b) => `<g stroke="${b}" stroke-opacity=".45" stroke-width="2">${Array.from({ length: 13 }, (_, i) => `<path d="M${6 + i * 7.5} 0v140"/>`).join('')}</g>${frame(b)}`,
  stars: (b) => `<g fill="${b}">${Array.from({ length: 28 }, (_, i) => `<circle cx="${(i * 37) % 92 + 4}" cy="${(i * 53) % 130 + 5}" r="${i % 3 ? 1 : 1.7}" opacity="${i % 2 ? 0.6 : 1}"/>`).join('')}</g>${frame(b)}`,
  crest: (b) => `<g stroke="${b}" stroke-opacity=".45" stroke-width="1.4">${Array.from({ length: 12 }, (_, i) => `<path d="M50 70L${50 + 70 * Math.cos((i * Math.PI) / 6)} ${70 + 70 * Math.sin((i * Math.PI) / 6)}"/>`).join('')}</g><circle cx="50" cy="70" r="14" fill="${b}" fill-opacity=".85"/><circle cx="50" cy="70" r="22" fill="none" stroke="${b}" stroke-width="2"/>${frame(b)}`,
  mandala: (b) => `<g fill="none" stroke="${b}" stroke-opacity=".7" stroke-width="1.3">${[8, 16, 24, 32, 40].map((r) => `<circle cx="50" cy="70" r="${r}"/>`).join('')}${Array.from({ length: 16 }, (_, i) => `<path d="M50 70L${50 + 40 * Math.cos((i * Math.PI) / 8)} ${70 + 40 * Math.sin((i * Math.PI) / 8)}"/>`).join('')}</g><circle cx="50" cy="70" r="4" fill="${b}"/>${frame(b)}`,
  feathers: (b, u) => `<defs><pattern id="${u}p" width="12" height="14" patternUnits="userSpaceOnUse"><ellipse cx="6" cy="0" rx="5" ry="6" fill="${b}" fill-opacity=".55"/><ellipse cx="0" cy="7" rx="5" ry="6" fill="${b}" fill-opacity=".3"/><ellipse cx="12" cy="7" rx="5" ry="6" fill="${b}" fill-opacity=".3"/></pattern></defs><rect width="100" height="140" fill="url(#${u}p)"/>${frame(b)}`,
  grid: (b) => `<g stroke="${b}" stroke-opacity=".55" stroke-width=".8">${Array.from({ length: 11 }, (_, i) => `<path d="M${i * 10} 0v140"/>`).join('')}${Array.from({ length: 15 }, (_, i) => `<path d="M0 ${i * 10}h100"/>`).join('')}</g>${frame(b)}`,
  lace: (b, u) => `<defs><pattern id="${u}p" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="2.6" fill="none" stroke="${b}" stroke-opacity=".6" stroke-width="1"/><circle cx="0" cy="0" r=".9" fill="${b}" fill-opacity=".6"/></pattern></defs><rect width="100" height="140" fill="url(#${u}p)"/>${frame(b)}`,
  dragon: (b) => `<g stroke="${b}" stroke-opacity=".4" stroke-width="1.3">${Array.from({ length: 14 }, (_, i) => `<path d="M50 170L${50 + 130 * Math.cos(((i * 13 + 200) * Math.PI) / 180)} ${170 + 130 * Math.sin(((i * 13 + 200) * Math.PI) / 180)}"/>`).join('')}</g><circle cx="50" cy="62" r="18" fill="none" stroke="${b}" stroke-width="2.5"/><circle cx="50" cy="62" r="9" fill="${b}"/><circle cx="50" cy="62" r="26" fill="none" stroke="${b}" stroke-opacity=".5"/>${frame(b)}`,
};

/** Back of a card. `config` = { primary, secondary, pattern } from the store catalog. */
export function CardBackSvg({ config, width = 70, title }) {
  const u = `cb${useId().replace(/[^a-z0-9]/gi, '')}`;
  const a = color(config?.primary, '#9f1239');
  const b = color(config?.secondary, '#fcd34d');
  const pattern = config?.pattern;
  const premium = PREMIUM[pattern];
  const inner = premium ? wrap(a, b, premium(b), u) : `<rect width="100" height="140" fill="${a}"/>${(SIMPLE[pattern] || SIMPLE.diamonds)(b, u)}`;
  return (
    <svg className="cosmetic-svg card-back-svg" viewBox="0 0 100 140" width={width} height={(width * 140) / 100} role="img" aria-label={title || 'Card back'}
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: `<clipPath id="${u}c"><rect width="100" height="140" rx="9"/></clipPath><g clip-path="url(#${u}c)">${inner}</g><rect x=".6" y=".6" width="98.8" height="138.8" rx="9" fill="none" stroke="rgba(0,0,0,.35)"/>` }} />
  );
}

/** Face designs: ink / paper / border per catalog style. `court` styles draw J/Q/K/A court art, `dark` styles use light suit colours, `shine` styles carry a slow gold sweep. */
const FACES = {
  classic: { bg: '#ffffff', ink: null, border: '#d1d5db' },
  bold: { bg: '#fffdf5', ink: null, border: '#111827', bold: true },
  minimal: { bg: '#f9fafb', ink: null, border: '#e5e7eb', thin: true },
  royal: { bg: '#fff7e0', ink: null, border: '#b8860b', gold: true },
  neon: { bg: '#0b0b1e', ink: '#22d3ee', border: '#22d3ee', glow: true },
  large: { bg: '#ffffff', ink: null, border: '#9ca3af', large: true },
  goldleaf: { bg: '#fffaf0', ink: null, border: '#d4a017', gold: true, leaf: true },
  jewel: { bg: '#fdf4ff', ink: null, border: '#7e22ce', jewel: true },
  imperial: { bg: 'gold', ink: '#3b2503', border: '#8a5a00' },
  diamondroyal: { bg: '#0b0b0f', ink: '#f5c542', border: '#f5c542', gold: true },
  parchment: { bg: '#f3e6c4', ink: null, border: '#8a6a3a', court: '#b08a4a' },
  cyber: { bg: '#0a0f1f', ink: null, border: '#22d3ee', court: '#22d3ee', dark: true, glow: true },
  emerald: { bg: '#ecfdf5', ink: null, border: '#047857', court: '#d4a017', ring: '#c9a227' },
  ruby: { bg: '#fff1f2', ink: null, border: '#be123c', court: '#d4a017', ring: '#c9a227' },
  obsidian: { bg: '#0d0b08', ink: null, border: '#e8b53a', court: '#f5c542', dark: true, ring: '#b8860b', shine: true },
  dragoncourt: { bg: '#1a0606', ink: null, border: '#e8b53a', court: '#f5c542', dark: true, ring: '#b8860b', shine: true },
};
export const SUITS = { S: '\u2660', H: '\u2665', D: '\u2666', C: '\u2663' };
const SUIT_DEFAULT = { H: '#dc2626', D: '#dc2626', C: '#111827', S: '#111827' };
/** Suit colours on dark faces (same values as the player app's SUIT_LIGHT). */
const LIGHT_2 = { H: '#ff9a8a', D: '#ff9a8a', C: '#f5f5f4', S: '#f5f5f4' };
const LIGHT_4 = { H: '#ff9a8a', D: '#7dd3fc', C: '#86efac', S: '#f5f5f4' };

/** Court art for J, Q, K and A (60 x 80 box). Same drawings as the player app's PlayingCard. */
function Court({ rank, gold }) {
  const g = { fill: gold };
  const body = { fillOpacity: 0.78 };
  const none = { fill: 'none' };
  const art = {
    K: <><path d="M12 26l4-14 8 8 6-12 6 12 8-8 4 14z" {...g} /><path d="M30 2v6M27 5h6" /><ellipse cx="30" cy="40" rx="10" ry="12" {...none} /><path d="M22 46q8 14 16 0M24 38h4M32 38h4" {...none} /><path d="M6 78c0-14 10-20 24-20s24 6 24 20z" {...body} /></>,
    Q: <><path d="M14 26l3-12 7 7 6-11 6 11 7-7 3 12z" {...g} /><circle cx="30" cy="9" r="2.4" {...g} /><ellipse cx="30" cy="40" rx="9" ry="12" {...none} /><path d="M20 34q-6 14-2 30M40 34q6 14 2 30M25 40h3M32 40h3M26 48q4 3 8 0" {...none} /><path d="M8 78c0-12 9-18 22-18s22 6 22 18z" {...body} /></>,
    J: <><path d="M14 24q16-20 32 0z" {...g} /><path d="M42 20q10-12 14-4q-6 0-8 8" {...none} /><ellipse cx="30" cy="40" rx="9" ry="11" {...none} /><path d="M25 38h3M32 38h3M26 46q4 3 8 0" {...none} /><path d="M8 78l6-18h32l6 18z" {...body} /><path d="M22 60l8 8 8-8" {...none} /></>,
    A: <><path d="M10 54Q4 30 18 14M50 54Q56 30 42 14M12 44q4 4 8 2M48 44q-4 4-8 2M10 34q5 2 8-2M50 34q-5 2-8-2M14 24q5 0 6-4M46 24q-5 0-6-4" {...none} /><circle cx="30" cy="40" r="22" {...none} /></>,
  }[rank];
  return art ? <g transform="translate(20 22)" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{art}</g> : null;
}

/** Front of a card in a face style. `suits` = { hearts, diamonds, clubs, spades } colours. */
export function CardFaceSvg({ style = 'classic', card = 'AS', suits, width = 70, title }) {
  const u = `cf${useId().replace(/[^a-z0-9]/gi, '')}`;
  const f = FACES[style] || FACES.classic;
  const rank = card.slice(0, -1);
  const suit = card.slice(-1);
  const sc = { H: suits?.hearts || SUIT_DEFAULT.H, D: suits?.diamonds || SUIT_DEFAULT.D, C: suits?.clubs || SUIT_DEFAULT.C, S: suits?.spades || SUIT_DEFAULT.S };
  const light = suits?.diamonds && suits.diamonds !== suits.hearts ? LIGHT_4 : LIGHT_2;
  if (f.court && !f.dark && sc.C === '#16a34a') sc.C = '#166534'; // deeper green clubs on tinted paper (same as the player app)
  const ink = f.ink || (f.dark ? light[suit] : sc[suit]);
  const bg = f.bg === 'gold' ? `url(#${u}g)` : f.bg;
  const idx = f.large ? 17 : 12;
  const court = f.court && ['J', 'Q', 'K', 'A'].includes(rank);
  const small = court && rank !== 'A';
  return (
    <svg className="cosmetic-svg card-face-svg" viewBox="0 0 100 140" width={width} height={(width * 140) / 100} role="img" aria-label={title || `Card face ${style}`}>
      <defs>
        <linearGradient id={`${u}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b8860b" /><stop offset=".45" stopColor="#fde68a" /><stop offset="1" stopColor="#b8860b" /></linearGradient>
        <linearGradient id={`${u}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f5c542" stopOpacity="0" /><stop offset=".5" stopColor="#f5c542" stopOpacity=".5" /><stop offset="1" stopColor="#f5c542" stopOpacity="0" /></linearGradient>
        <clipPath id={`${u}c`}><rect x="1" y="1" width="98" height="138" rx="9" /></clipPath>
        {f.glow && <filter id={`${u}n`}><feGaussianBlur stdDeviation="1.6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>}
      </defs>
      <rect x="1" y="1" width="98" height="138" rx="9" fill={bg} stroke={f.border} strokeWidth={f.bold ? 3 : f.thin ? 1 : 2} />
      {(f.gold || f.jewel) && <rect x="6" y="6" width="88" height="128" rx="6" fill="none" stroke={f.jewel ? '#a855f7' : '#d4a017'} strokeWidth="1.2" strokeDasharray={f.leaf ? '3 2' : undefined} />}
      {f.ring && <rect x="5" y="5" width="90" height="130" rx="6" fill="none" stroke={f.ring} strokeWidth="1.2" />}
      <g fill={ink} filter={f.glow ? `url(#${u}n)` : undefined} fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700">
        <text x="9" y={idx + 8} fontSize={idx}>{rank}</text>
        <text x="9" y={idx + 8 + idx * 0.9} fontSize={idx * 0.85}>{SUITS[suit]}</text>
        {small ? <text x="50" y="128" fontSize="17" textAnchor="middle">{SUITS[suit]}</text> : <text x="50" y="86" fontSize={court ? 30 : 46} textAnchor="middle" opacity={court ? 0.25 : 1}>{SUITS[suit]}</text>}
        <g transform="rotate(180 50 70)"><text x="9" y={idx + 8} fontSize={idx}>{rank}</text><text x="9" y={idx + 8 + idx * 0.9} fontSize={idx * 0.85}>{SUITS[suit]}</text></g>
      </g>
      {court && <g style={{ color: ink }}><Court rank={rank} gold={f.court} /></g>}
      {f.jewel && [[12, 12], [88, 12], [12, 128], [88, 128]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#a855f7" stroke="#fff" strokeWidth=".6" />)}
      {f.shine && <g clipPath={`url(#${u}c)`}><rect className="face-shimmer" x="-60" y="0" width="60" height="140" fill={`url(#${u}s)`} /></g>}
    </svg>
  );
}

/** Background graphics per table theme (drawn inside the felt): kind + colour. */
export const THEME_FX = {
  'royal-velvet': { kind: 'diamonds', color: '#e9b949' }, 'galaxy-night': { kind: 'stars', color: '#c7d2fe' }, 'golden-sultan': { kind: 'diamonds', color: '#fde047' }, 'emerald-dragon': { kind: 'suits', color: '#fbbf24' },
  'midnight-blue': { kind: 'stars', color: '#93c5fd' }, 'casino-royale': { kind: 'suits', color: '#f5c542' }, 'sakura-garden': { kind: 'petals', color: '#fbcfe8' }, 'arctic-ice': { kind: 'snow', color: '#bae6fd' },
  'neon-city': { kind: 'grid', color: '#22d3ee', color2: '#f472b6' }, 'ruby-palace': { kind: 'rays', color: '#fcd34d', animated: true }, 'desert-gold': { kind: 'dunes', color: '#fde047', animated: true }, volcano: { kind: 'embers', color: '#fb923c', animated: true },
};
const dots = (pts, c, r = 1.4) => pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill={c} fillOpacity=".6" />);
function ThemeFx({ fx }) {
  const c = fx.color;
  switch (fx.kind) {
    case 'stars': return <g>{dots([[40, 30], [62, 24], [98, 34], [120, 28], [50, 78], [110, 82], [80, 90], [30, 62]], c)}</g>;
    case 'snow': return <g>{dots([[36, 28], [56, 40], [78, 26], [100, 38], [124, 30], [48, 82], [90, 86], [118, 78]], c, 1.8)}</g>;
    case 'embers': return <g className="fx-rise">{dots([[40, 84], [60, 70], [86, 88], [104, 62], [120, 82], [74, 50]], c, 1.8)}</g>;
    case 'petals': return <g fill={c} fillOpacity=".55">{[[40, 34, 30], [70, 62, -25], [102, 38, 40], [124, 76, 10], [54, 84, 50]].map(([x, y, a]) => <ellipse key={x} cx={x} cy={y} rx="5" ry="2.6" transform={`rotate(${a} ${x} ${y})`} />)}</g>;
    case 'grid': return <g fill="none" strokeOpacity=".4"><path d="M20 38h120M20 56h120M20 74h120" stroke={fx.color2} /><path d="M56 20v72M80 20v72M104 20v72" stroke={c} /></g>;
    case 'rays': return <g stroke={c} strokeOpacity=".35" strokeWidth="1.4">{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M80 6L${(80 + 90 * Math.cos(((i * 15 + 15) * Math.PI) / 180)).toFixed(1)} ${(6 + 90 * Math.sin(((i * 15 + 15) * Math.PI) / 180)).toFixed(1)}`} />)}</g>;
    case 'dunes': return <g fill="none" stroke={c} strokeOpacity=".4" strokeWidth="1.4"><path d="M24 44q14-8 28 0t28 0t28 0t28 0M24 70q14-8 28 0t28 0t28 0t28 0" /></g>;
    case 'suits': return <g fill={c} fillOpacity=".3" fontSize="14" fontFamily="serif"><text x="38" y="38">{'\u2660'}</text><text x="108" y="38">{'\u2665'}</text><text x="52" y="86">{'\u2666'}</text><text x="100" y="84">{'\u2663'}</text></g>;
    default: return <g fill="none" stroke={c} strokeOpacity=".3"><path d="M80 18l24 28-24 28-24-28z" /><path d="M80 32l12 14-12 14-12-14z" /></g>;
  }
}

/** Oval table: rim, felt, accent ring, graphics, a card back and four seats. `config` = { felt, rim, cardBack, accent }; `themeKey` picks the graphics. */
export function TableThemeSvg({ config, themeKey, width = 150, title }) {
  const u = `tt${useId().replace(/[^a-z0-9]/gi, '')}`;
  const felt = config?.felt || {};
  const rim = config?.rim || {};
  const base = color(felt.base, '#0f5132'); const mid = color(felt.mid, '#0b3d26'); const edge = color(felt.edge, '#062417');
  const rimColor = color(rim.color, '#5b3a1e'); const hi = color(rim.highlight, '#8a5a2e');
  const accent = color(config?.accent, '#f5c542');
  const back = { primary: color(config?.cardBack?.primary, '#1e3a8a'), secondary: color(config?.cardBack?.secondary, '#c9a227') };
  const fx = THEME_FX[themeKey];
  return (
    <svg className="cosmetic-svg table-theme-svg" viewBox="0 0 160 110" width={width} height={(width * 110) / 160} role="img" aria-label={title || 'Table theme'}>
      <defs>
        <radialGradient id={`${u}f`} cx=".5" cy=".42" r=".7"><stop offset="0" stopColor={base} /><stop offset=".65" stopColor={mid} /><stop offset="1" stopColor={edge} /></radialGradient>
        <linearGradient id={`${u}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={hi} /><stop offset=".5" stopColor={rimColor} /><stop offset="1" stopColor={hi} /></linearGradient>
        <clipPath id={`${u}c`}><ellipse cx="80" cy="56" rx="68" ry="41" /></clipPath>
      </defs>
      <ellipse cx="80" cy="56" rx="76" ry="48" fill={`url(#${u}r)`} />
      <ellipse cx="80" cy="56" rx="68" ry="41" fill={`url(#${u}f)`} stroke="rgba(0,0,0,.4)" />
      {fx && <g clipPath={`url(#${u}c)`} className={fx.animated ? 'fx-soft' : undefined} data-testid="theme-fx"><ThemeFx fx={fx} /></g>}
      <ellipse cx="80" cy="56" rx="50" ry="28" fill="none" stroke={accent} strokeOpacity=".55" strokeWidth="1.4" />
      <rect x="73" y="45" width="14" height="20" rx="2.5" fill={back.primary} stroke={back.secondary} strokeWidth="1.2" />
      <path d="M76 55h8M80 51v8" stroke={back.secondary} strokeWidth="1" />
      {[[80, 12], [80, 100], [16, 56], [144, 56]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4.5" fill={accent} stroke="rgba(0,0,0,.45)" />)}
    </svg>
  );
}

/** The four suit colours of a colour scheme. */
export function SuitColorsSvg({ config, width = 90, title }) {
  const s = config || {};
  const list = [['\u2665', s.hearts], ['\u2666', s.diamonds], ['\u2663', s.clubs], ['\u2660', s.spades]];
  return (
    <svg className="cosmetic-svg suit-colors-svg" viewBox="0 0 120 40" width={width} height={(width * 40) / 120} role="img" aria-label={title || 'Suit colours'}>
      <rect width="120" height="40" rx="8" fill="#fff" stroke="#d1d5db" />
      {list.map(([g, c], i) => <text key={g} x={15 + i * 30} y="29" fontSize="26" textAnchor="middle" fill={color(c, '#111827')}>{g}</text>)}
    </svg>
  );
}

const TYPE_ALT = { CARD_BACK: 'card back', CARD_FACE: 'card front', TABLE_THEME: 'table theme' };
export const RARITY_GLOW = { COMMON: '#9ca3af', RARE: '#38bdf8', EPIC: '#c084fc', LEGENDARY: '#fbbf24' };

/** Picks the right artwork for a catalog item. `size` scales it; the wrapper carries the rarity glow. */
export function ItemArt({ item, size = 1, glow = true }) {
  let art;
  const image = item.config?.image;
  if (typeof image === 'string' && image.startsWith('/store/')) {
    // artwork supplied as a PNG (public/store): backs and card fronts are 5:7 cards, table themes are wide
    const table = item.type === 'TABLE_THEME';
    art = <img className={`cosmetic-img ${table ? 'cosmetic-img--table' : ''}`} src={image} alt={`${item.name} ${TYPE_ALT[item.type] || ''}`.trim()} width={(table ? 130 : 70) * size} height={(table ? 66 : 98) * size} loading="lazy" />;
  } else if (item.type === 'CARD_BACK') art = <CardBackSvg config={item.config} width={70 * size} title={`${item.name} card back`} />;
  else if (item.type === 'CARD_FACE') art = <CardFaceSvg style={item.config?.style || item.config} card="AS" width={70 * size} title={`${item.name} card face`} />;
  else if (item.type === 'TABLE_THEME') art = <TableThemeSvg config={item.config} themeKey={item.key} width={130 * size} title={`${item.name} table theme`} />;
  else art = <SuitColorsSvg config={item.config} width={96 * size} title={`${item.name} suit colours`} />;
  return <span className={`item-art ${glow ? `glow-${(item.rarity || 'COMMON').toLowerCase()}` : ''}`} data-testid={`art-${item.key}`} style={{ '--glow': RARITY_GLOW[item.rarity] || RARITY_GLOW.COMMON }}>{art}</span>;
}

/** True when the admin app can draw a store item (so no tile renders blank). */
export function hasPreview(item) {
  if (typeof item.config?.image === 'string' && item.config.image.startsWith('/store/')) return true;
  if (item.type === 'CARD_BACK') return !!(PREMIUM[item.config?.pattern] || SIMPLE[item.config?.pattern]);
  if (item.type === 'CARD_FACE') return !!FACES[item.config?.style || item.config];
  if (item.type === 'SUIT_COLORS') return !!item.config?.hearts;
  if (item.type === 'TABLE_THEME') return !!(THEME_FX[item.key] && item.config?.felt && item.config?.rim);
  return false;
}