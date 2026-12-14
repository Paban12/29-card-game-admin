import { useId } from 'react';

/** Robot avatar catalog keys: robot-1 .. robot-12. Keep identical in admin-app and player-app. */
export const ROBOT_AVATAR_KEYS = Array.from({ length: 12 }, (_, i) => `robot-${i + 1}`);

const BG = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#64748b', '#84cc16', '#06b6d4'];
const BODY = ['#e0e7ff', '#e0f2fe', '#d1fae5', '#fef3c7', '#fee2e2', '#ede9fe', '#fce7f3', '#ccfbf1', '#ffedd5', '#e2e8f0', '#ecfccb', '#cffafe'];
const EYES = ['round', 'visor', 'square', 'cyclops'];
const MOUTH = ['grill', 'smile', 'line'];
const ANT = ['ball', 'dual', 'bolt'];

export const isRobotAvatar = (key) => typeof key === 'string' && ROBOT_AVATAR_KEYS.includes(key);

function Eyes({ kind, ink }) {
  if (kind === 'visor') return <rect x="19" y="27" width="26" height="8" rx="4" fill={ink} />;
  if (kind === 'square') return <><rect x="21" y="26" width="8" height="8" rx="1.5" fill={ink} /><rect x="35" y="26" width="8" height="8" rx="1.5" fill={ink} /></>;
  if (kind === 'cyclops') return <circle cx="32" cy="30" r="6" fill={ink} />;
  return <><circle cx="25" cy="30" r="4" fill={ink} /><circle cx="39" cy="30" r="4" fill={ink} /></>;
}
function Mouth({ kind, ink }) {
  if (kind === 'smile') return <path d="M24 42 Q32 49 40 42" stroke={ink} strokeWidth="2.5" fill="none" strokeLinecap="round" />;
  if (kind === 'line') return <rect x="24" y="42" width="16" height="3" rx="1.5" fill={ink} />;
  return <g fill={ink}>{[0, 1, 2, 3].map((i) => <rect key={i} x={23 + i * 4.5} y="41" width="3" height="6" rx="1" />)}</g>;
}
function Antenna({ kind, ink, accent }) {
  if (kind === 'dual') return <g stroke={ink} strokeWidth="2"><line x1="22" y1="16" x2="18" y2="8" /><line x1="42" y1="16" x2="46" y2="8" /><circle cx="18" cy="7" r="2.5" fill={accent} stroke="none" /><circle cx="46" cy="7" r="2.5" fill={accent} stroke="none" /></g>;
  if (kind === 'bolt') return <path d="M33 16 L29 9 L34 9 L30 2" stroke={accent} strokeWidth="2.5" fill="none" strokeLinejoin="round" strokeLinecap="round" />;
  return <g><line x1="32" y1="16" x2="32" y2="8" stroke={ink} strokeWidth="2" /><circle cx="32" cy="6" r="3.5" fill={accent} /></g>;
}

/** Inline SVG robot avatar. Unknown keys fall back to robot-1. */
export default function RobotAvatar({ avatar, size = 44, title, className = '' }) {
  const uid = useId();
  const n = isRobotAvatar(avatar) ? Number(avatar.split('-')[1]) - 1 : 0;
  const ink = '#1f2937';
  const square = n % 2 === 1;
  const label = title || `Robot avatar ${n + 1}`;
  return (
    <svg
      className={`robot-avatar ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-labelledby={`${uid}-t`}
      data-avatar={ROBOT_AVATAR_KEYS[n]}
    >
      <title id={`${uid}-t`}>{label}</title>
      <circle cx="32" cy="32" r="32" fill={BG[n]} />
      <Antenna kind={ANT[n % 3]} ink={ink} accent="#fde047" />
      <rect x="14" y="16" width="36" height="36" rx={square ? 6 : 16} fill={BODY[n]} stroke={ink} strokeWidth="2" />
      <rect x="8" y="28" width="5" height="12" rx="2.5" fill={ink} />
      <rect x="51" y="28" width="5" height="12" rx="2.5" fill={ink} />
      <Eyes kind={EYES[n % 4]} ink={ink} />
      <Mouth kind={MOUTH[Math.floor(n / 4) % 3]} ink={ink} />
    </svg>
  );
}