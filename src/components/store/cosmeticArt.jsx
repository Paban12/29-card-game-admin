import { useId } from 'react';

/**
 * Store artwork drawn as inline SVG (no image files). The premium card-back drawings are copied from the player app
 * (player-app/src/utils/cardArt.js) and the simple patterns mirror its gradient patterns, so the admin previews look
 * like what players see. Colours come from the catalog config and are validated before they reach the markup.
 */
const HEX = /^#[0-9a-f]{3,8}$/i;
const color = (c, fallback) => (typeof c === 'string' && HEX.test(c) ? c : fallback);

const frame = (g) => `<rect x="4" y="4" width="92" height="132" rx="8" fill="none" stroke="${g}" stroke-width="2.5"/><rect x="9" y="9" width="82" height="122" rx="5" fill="none" stroke="${g}" stroke-opacity=".5" stroke-width="1"/>`;
const wrap = (a, b, body, u) => `<defs><linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b}"/><stop offset=".5" stop-color="#fde68a"/><stop offset="1" stop-color="${b}"/></linearGradient><radialGradient id="${u}r" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="${b}" stop-opacity=".45"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient></defs><rect width="100" height="140" fill="${a}"/><rect width="100" height="140" fill="url(#${u}r)"/>${body.replace(/url\(#g\)/g, `url(#${u}g)`)}`;

/** Premium backs (copied from the player app). `url(#g)` is rewritten to a per-instance gradient id by wrap(). */
const PREMIUM = {
  'royal-dragon': (b) => `${frame(b)}<path d="M50 28c-14 0-22 10-18 22 3 9 14 10 14 18 0 7-8 9-8 16 0 8 10 12 18 8 11-5 6-17-1-21-6-4-3-10 3-13 10-6 8-26-8-30z" fill="none" stroke="url(#g)" stroke-width="4" stroke-linecap="round"/><circle cx="43" cy="36" r="2.6" fill="${b}"/><path d="M36 30l-8-8 11 3M58 32l9-8-4 11" fill="${b}"/><path d="M22 118c12-8 20 2 28-6s16-2 28 6" fill="none" stroke="${b}" stroke-width="2"/>`,
  samurai: (b) => `${frame(b)}<g stroke="${b}" stroke-opacity=".28" stroke-width=".8"><path d="M0 35h100M0 70h100M0 105h100M25 0v140M50 0v140M75 0v140"/></g><path d="M26 74c0-22 10-34 24-34s24 12 24 34c-8 6-16 8-24 8s-16-2-24-8z" fill="none" stroke="${b}" stroke-width="3.5"/><path d="M50 40l-12-18 12 8 12-8z" fill="${b}"/><path d="M34 70h32M38 62l24 0" stroke="#22d3ee" stroke-width="3" stroke-linecap="round"/><path d="M30 98l40 16M70 98L30 114" stroke="${b}" stroke-width="2" opacity=".8"/>`,
  'ice-diamond': (b) => `${frame(b)}<path d="M50 24l26 28-26 62-26-62z" fill="${b}" fill-opacity=".22" stroke="${b}" stroke-width="3"/><path d="M24 52h52M38 52l12 62 12-62M50 24l-12 28M50 24l12 28" fill="none" stroke="${b}" stroke-opacity=".8" stroke-width="1.6"/><g fill="${b}"><circle cx="20" cy="30" r="1.6"/><circle cx="80" cy="40" r="1.2"/><circle cx="22" cy="110" r="1.4"/><circle cx="78" cy="108" r="1.8"/></g>`,
  'golden-crown': (b) => `${frame(b)}<path d="M24 92l-4-40 18 16 12-26 12 26 18-16-4 40z" fill="url(#g)" stroke="#8a5a00" stroke-width="1.5" stroke-linejoin="round"/><rect x="24" y="92" width="52" height="9" rx="2" fill="url(#g)" stroke="#8a5a00" stroke-width="1.5"/><g fill="#dc2626"><circle cx="50" cy="96.5" r="2.4"/></g><g fill="url(#g)"><circle cx="20" cy="50" r="3.2"/><circle cx="50" cy="38" r="3.4"/><circle cx="80" cy="50" r="3.2"/></g><path d="M30 118h40" stroke="${b}" stroke-width="2" stroke-linecap="round"/>`,
  galaxy: (b) => `${frame(b)}<g fill="none" stroke="${b}" stroke-linecap="round"><path d="M50 70c0-8 10-8 10 0s-16 10-16 0 24-18 28 0-30 26-36 0 38-36 44 0" stroke-width="2.4"/><path d="M50 70c0-14 18-14 18 0" stroke-width="1" opacity=".6"/></g><circle cx="50" cy="70" r="5" fill="url(#g)"/><g fill="#fde68a"><circle cx="18" cy="24" r="1.2"/><circle cx="80" cy="30" r="1.6"/><circle cx="26" cy="112" r="1.5"/><circle cx="76" cy="118" r="1.2"/><circle cx="84" cy="80" r="1"/><circle cx="14" cy="76" r="1"/></g>`,
  phoenix: (b) => `${frame(b)}<path d="M50 34c4 10 2 16-2 22 8-2 14-8 16-16 8 12 2 28-8 34 12-2 20-12 24-24 2 18-8 36-30 40-22-4-32-22-30-40 4 12 12 22 24 24-10-6-16-22-8-34 2 8 8 14 16 16-4-6-6-12-2-22z" fill="none" stroke="url(#g)" stroke-width="3" stroke-linejoin="round"/><path d="M34 112c6-10 10 0 16-8 6 8 10-2 16 8" fill="none" stroke="#f97316" stroke-width="2.4" stroke-linecap="round"/><circle cx="50" cy="52" r="2.4" fill="${b}"/>`,
};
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

/** Face designs: ink / paper / border per catalog style. */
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
};
export const SUITS = { S: '\u2660', H: '\u2665', D: '\u2666', C: '\u2663' };
const SUIT_DEFAULT = { H: '#dc2626', D: '#dc2626', C: '#111827', S: '#111827' };

/** Front of a card in a face style. `suits` = { hearts, diamonds, clubs, spades } colours. */
export function CardFaceSvg({ style = 'classic', card = 'AS', suits, width = 70, title }) {
  const u = `cf${useId().replace(/[^a-z0-9]/gi, '')}`;
  const f = FACES[style] || FACES.classic;
  const rank = card.slice(0, -1);
  const suit = card.slice(-1);
  const sc = { H: suits?.hearts || SUIT_DEFAULT.H, D: suits?.diamonds || SUIT_DEFAULT.D, C: suits?.clubs || SUIT_DEFAULT.C, S: suits?.spades || SUIT_DEFAULT.S };
  const ink = f.ink || sc[suit];
  const bg = f.bg === 'gold' ? `url(#${u}g)` : f.bg;
  const idx = f.large ? 17 : 12;
  return (
    <svg className="cosmetic-svg card-face-svg" viewBox="0 0 100 140" width={width} height={(width * 140) / 100} role="img" aria-label={title || `Card face ${style}`}>
      <defs>
        <linearGradient id={`${u}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b8860b" /><stop offset=".45" stopColor="#fde68a" /><stop offset="1" stopColor="#b8860b" /></linearGradient>
        {f.glow && <filter id={`${u}n`}><feGaussianBlur stdDeviation="1.6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>}
      </defs>
      <rect x="1" y="1" width="98" height="138" rx="9" fill={bg} stroke={f.border} strokeWidth={f.bold ? 3 : f.thin ? 1 : 2} />
      {(f.gold || f.jewel) && <rect x="6" y="6" width="88" height="128" rx="6" fill="none" stroke={f.jewel ? '#a855f7' : '#d4a017'} strokeWidth="1.2" strokeDasharray={f.leaf ? '3 2' : undefined} />}
      <g fill={ink} filter={f.glow ? `url(#${u}n)` : undefined} fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700">
        <text x="9" y={idx + 8} fontSize={idx}>{rank}</text>
        <text x="9" y={idx + 8 + idx * 0.9} fontSize={idx * 0.85}>{SUITS[suit]}</text>
        <text x="50" y="86" fontSize="46" textAnchor="middle">{SUITS[suit]}</text>
        <g transform="rotate(180 50 70)"><text x="9" y={idx + 8} fontSize={idx}>{rank}</text><text x="9" y={idx + 8 + idx * 0.9} fontSize={idx * 0.85}>{SUITS[suit]}</text></g>
      </g>
      {f.jewel && [[12, 12], [88, 12], [12, 128], [88, 128]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#a855f7" stroke="#fff" strokeWidth=".6" />)}
    </svg>
  );
}

/** Oval table: rim, felt, accent ring, a card back and four seats. `config` = { felt, rim, cardBack, accent }. */
export function TableThemeSvg({ config, width = 150, title }) {
  const u = `tt${useId().replace(/[^a-z0-9]/gi, '')}`;
  const felt = config?.felt || {};
  const rim = config?.rim || {};
  const base = color(felt.base, '#0f5132'); const mid = color(felt.mid, '#0b3d26'); const edge = color(felt.edge, '#062417');
  const rimColor = color(rim.color, '#5b3a1e'); const hi = color(rim.highlight, '#8a5a2e');
  const accent = color(config?.accent, '#f5c542');
  const back = { primary: color(config?.cardBack?.primary, '#1e3a8a'), secondary: color(config?.cardBack?.secondary, '#c9a227') };
  return (
    <svg className="cosmetic-svg table-theme-svg" viewBox="0 0 160 110" width={width} height={(width * 110) / 160} role="img" aria-label={title || 'Table theme'}>
      <defs>
        <radialGradient id={`${u}f`} cx=".5" cy=".42" r=".7"><stop offset="0" stopColor={base} /><stop offset=".65" stopColor={mid} /><stop offset="1" stopColor={edge} /></radialGradient>
        <linearGradient id={`${u}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={hi} /><stop offset=".5" stopColor={rimColor} /><stop offset="1" stopColor={hi} /></linearGradient>
      </defs>
      <ellipse cx="80" cy="56" rx="76" ry="48" fill={`url(#${u}r)`} />
      <ellipse cx="80" cy="56" rx="68" ry="41" fill={`url(#${u}f)`} stroke="rgba(0,0,0,.4)" />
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

export const RARITY_GLOW = { COMMON: '#9ca3af', RARE: '#38bdf8', EPIC: '#c084fc', LEGENDARY: '#fbbf24' };

/** Picks the right artwork for a catalog item. `size` scales it; the wrapper carries the rarity glow. */
export function ItemArt({ item, size = 1, glow = true }) {
  let art;
  if (item.type === 'CARD_BACK') art = <CardBackSvg config={item.config} width={70 * size} title={`${item.name} card back`} />;
  else if (item.type === 'CARD_FACE') art = <CardFaceSvg style={item.config?.style || item.config} card="AS" width={70 * size} title={`${item.name} card face`} />;
  else if (item.type === 'TABLE_THEME') art = <TableThemeSvg config={item.config} width={130 * size} title={`${item.name} table theme`} />;
  else art = <SuitColorsSvg config={item.config} width={96 * size} title={`${item.name} suit colours`} />;
  return <span className={`item-art ${glow ? `glow-${(item.rarity || 'COMMON').toLowerCase()}` : ''}`} data-testid={`art-${item.key}`} style={{ '--glow': RARITY_GLOW[item.rarity] || RARITY_GLOW.COMMON }}>{art}</span>;
}
