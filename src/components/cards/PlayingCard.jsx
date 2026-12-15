import { useId } from 'react';

/** Suit codes used by the game engine: S spades, H hearts, D diamonds, C clubs. Cards are drawn as SVG, never as images. */
export const SUITS = {
  S: { name: 'Spades', color: '#111827', path: 'M12 2 C12 2 3 9 3 14 a4.5 4.5 0 0 0 8 2.8 L10 22 h4 l-1-5.2 A4.5 4.5 0 0 0 21 14 C21 9 12 2 12 2 Z' },
  H: { name: 'Hearts', color: '#dc2626', path: 'M12 21 C12 21 2 14 2 8.2 A5 5 0 0 1 12 6 A5 5 0 0 1 22 8.2 C22 14 12 21 12 21 Z' },
  D: { name: 'Diamonds', color: '#dc2626', path: 'M12 2 L21 12 L12 22 L3 12 Z' },
  C: { name: 'Clubs', color: '#111827', path: 'M12 2 a4.2 4.2 0 0 0-3.6 6.4 A4.2 4.2 0 1 0 11 14.6 L10 22 h4 l-1-7.4 A4.2 4.2 0 1 0 15.6 8.4 A4.2 4.2 0 0 0 12 2 Z' },
};

/** Split an engine card code ("JH", "10S", "JK1") into { rank, suit, joker }. Returns null for unknown input. */
export function parseCard(code) {
  if (typeof code !== 'string' || code.length < 2) return null;
  if (/^JK\d?$/.test(code)) return { rank: 'JK', suit: 'JK', joker: true };
  const suit = code.slice(-1);
  const rank = code.slice(0, -1);
  return SUITS[suit] ? { rank, suit, joker: false } : null;
}

export function SuitIcon({ suit, size = 16, title }) {
  const s = SUITS[suit];
  if (!s) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={title || s.name} className="suit-icon">
      <path d={s.path} fill={s.color} />
    </svg>
  );
}

/**
 * One playing card. Pass `code` ("JH"), or `back` for a face-down card. `flip` turns the card over on hover.
 * Sizes are controlled by `width`; the height keeps the 5:7 card ratio.
 */
export default function PlayingCard({ code, back = false, width = 56, flip = false, className = '', title }) {
  const gid = useId().replace(/:/g, '');
  const card = back ? null : parseCard(code);
  const height = Math.round(width * 1.4);
  const label = back ? 'Face-down card' : card ? (card.joker ? 'Joker' : `${card.rank} of ${SUITS[card.suit].name}`) : 'Unknown card';

  const face = card ? (
    card.joker ? (
      <g>
        <rect x="1" y="1" width="68" height="96" rx="7" fill="#fff" stroke="#c7d2fe" />
        <path d="M35 26 l5 12 13-2-8 10 8 10-13-2-5 12-5-12-13 2 8-10-8-10 13 2z" fill={`url(#gold-${gid})`} />
        <text x="35" y="86" textAnchor="middle" fontSize="9" fontWeight="700" fill="#7c3aed">JOKER</text>
      </g>
    ) : (
      <g>
        <rect x="1" y="1" width="68" height="96" rx="7" fill="#fff" stroke="#e2e8f0" />
        <text x="8" y="19" fontSize="15" fontWeight="800" fill={SUITS[card.suit].color} fontFamily="Georgia, serif">{card.rank}</text>
        <g transform="translate(6 22) scale(0.6)"><path d={SUITS[card.suit].path} fill={SUITS[card.suit].color} /></g>
        <g transform="translate(17 31) scale(1.6)"><path d={SUITS[card.suit].path} fill={SUITS[card.suit].color} /></g>
        <g transform="translate(70 98) rotate(180)">
          <text x="8" y="19" fontSize="15" fontWeight="800" fill={SUITS[card.suit].color} fontFamily="Georgia, serif">{card.rank}</text>
        </g>
      </g>
    )
  ) : null;

  const backFace = (
    <g>
      <rect x="1" y="1" width="68" height="96" rx="7" fill={`url(#back-${gid})`} stroke="#4338ca" />
      <rect x="7" y="7" width="56" height="84" rx="4" fill="none" stroke={`url(#gold-${gid})`} strokeWidth="1.4" />
      <path d="M35 28 L50 49 L35 70 L20 49 Z" fill="none" stroke={`url(#gold-${gid})`} strokeWidth="1.6" />
      <text x="35" y="55" textAnchor="middle" fontSize="15" fontWeight="800" fill={`url(#gold-${gid})`} fontFamily="Georgia, serif">29</text>
    </g>
  );

  return (
    <span className={`pcard ${flip ? 'pcard-flip' : ''} ${className}`} style={{ width, height }} title={title || label}>
      <span className="pcard-inner">
        <svg className="pcard-face pcard-front" viewBox="0 0 70 98" width={width} height={height} role="img" aria-label={label}>
          <defs>
            <linearGradient id={`gold-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f59e0b" /><stop offset="0.5" stopColor="#fbbf24" /><stop offset="1" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id={`back-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#312e81" /><stop offset="1" stopColor="#6d28d9" />
            </linearGradient>
          </defs>
          {back ? backFace : face || backFace}
        </svg>
        {flip && !back && (
          <svg className="pcard-face pcard-rear" viewBox="0 0 70 98" width={width} height={height} aria-hidden="true">
            <defs>
              <linearGradient id={`gold2-${gid}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f59e0b" /><stop offset="1" stopColor="#b45309" /></linearGradient>
              <linearGradient id={`back2-${gid}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#312e81" /><stop offset="1" stopColor="#6d28d9" /></linearGradient>
            </defs>
            <rect x="1" y="1" width="68" height="96" rx="7" fill={`url(#back2-${gid})`} stroke="#4338ca" />
            <rect x="7" y="7" width="56" height="84" rx="4" fill="none" stroke={`url(#gold2-${gid})`} strokeWidth="1.4" />
            <text x="35" y="55" textAnchor="middle" fontSize="15" fontWeight="800" fill={`url(#gold2-${gid})`} fontFamily="Georgia, serif">29</text>
          </svg>
        )}
      </span>
    </span>
  );
}

/** A fan of cards. `cards` is a list of codes; use `back` to fan face-down cards. */
export function CardFan({ cards = ['JS', 'JH', 'AD', 'QC'], width = 64, back = false, animate = true }) {
  const n = cards.length;
  return (
    <div className={`card-fan ${animate ? 'animate' : ''}`} style={{ width: width * (1 + n * 0.45), height: width * 1.7 }} aria-hidden="true">
      {cards.map((c, i) => {
        const t = n === 1 ? 0 : i / (n - 1) - 0.5;
        return (
          <span key={`${c}-${i}`} className="card-fan-item" style={{ '--rot': `${t * 36}deg`, '--x': `${t * width * n * 0.5}px`, '--i': i }}>
            <PlayingCard code={c} back={back} width={width} />
          </span>
        );
      })}
    </div>
  );
}
