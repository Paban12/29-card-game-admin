import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation, faChartLine, faShieldHalved, faClockRotateLeft, faUsersGear } from '@fortawesome/free-solid-svg-icons';
import { loginAdmin, selectIsAuthenticated } from '../features/adminAuth/adminAuthSlice';
import { SESSION_EXPIRED_KEY } from '../api/axiosInstance';
import useFormValidation from '../hooks/useFormValidation';
import { PasswordField, TextField } from '../components/form/Fields';
import { CardFan, SuitIcon } from '../components/cards/PlayingCard';
import { email as emailRule, maxLen, required } from '../utils/validators';

const REMEMBER_KEY = 'admin29.rememberEmail';
const SCHEMA = { email: [required('Enter your email'), emailRule(), maxLen(160)], password: [required('Enter your password'), maxLen(100)] };
export const SESSION_EXPIRED_TEXT = 'Your session expired. Please log in again.';

/** Turns any server / network message into plain words. Raw token errors are never shown. */
export function friendlyLoginError(message) {
  const m = String(message || '');
  if (/token|session|expired|unauthori[sz]ed/i.test(m)) return SESSION_EXPIRED_TEXT;
  if (/lock|disabled|blocked|inactive|suspend|too many|rate/i.test(m)) return 'This account is locked or turned off for now. Try again later or ask a super admin for help.';
  if (/network|server running|timeout/i.test(m)) return 'Cannot reach the server. Check your connection and try again.';
  if (/invalid|credential|password|email|not found|incorrect/i.test(m)) return 'Incorrect email or password. Please check them and try again.';
  return 'We could not sign you in. Please try again.';
}

function CrownLogo() {
  return (
    <svg className="crown-logo" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="29 Cards Admin crown">
      <defs>
        <linearGradient id="crownGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fde68a" /><stop offset="0.35" stopColor="#f59e0b" /><stop offset="0.7" stopColor="#fbbf24" /><stop offset="1" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <path d="M8 46 L4 18 L20 30 L32 10 L44 30 L60 18 L56 46 Z" fill="url(#crownGold)" stroke="#92400e" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="8" y="48" width="48" height="8" rx="3" fill="url(#crownGold)" stroke="#92400e" strokeWidth="1.5" />
      <circle cx="4" cy="18" r="3" fill="#f59e0b" /><circle cx="32" cy="10" r="3.4" fill="#f59e0b" /><circle cx="60" cy="18" r="3" fill="#f59e0b" />
      <text x="32" y="43" textAnchor="middle" fontSize="15" fontWeight="800" fill="#78350f" fontFamily="Georgia, serif">29</text>
    </svg>
  );
}

const FEATURES = [
  { icon: faChartLine, text: 'Live dashboard with real player and game numbers' },
  { icon: faClockRotateLeft, text: 'Full game, coin, store and robot history' },
  { icon: faUsersGear, text: 'Players, rooms, roles and rewards in one place' },
  { icon: faShieldHalved, text: 'Every admin action is recorded in the audit log' },
];

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { status, error } = useSelector((s) => s.adminAuth);
  const authed = useSelector(selectIsAuthenticated);
  const [expired, setExpired] = useState(false);
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem(REMEMBER_KEY)));
  const [loginError, setLoginError] = useState('');

  // The "session expired" notice is shown once: read the flag set by the API layer, then clear it.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_EXPIRED_KEY)) {
        sessionStorage.removeItem(SESSION_EXPIRED_KEY);
        setExpired(true);
      }
    } catch { /* storage unavailable */ }
  }, []);

  const form = useFormValidation({
    initial: { email: localStorage.getItem(REMEMBER_KEY) || '', password: '' },
    schema: SCHEMA,
    successMessage: 'Welcome back',
    onSubmit: async (v) => {
      setLoginError('');
      setExpired(false);
      const res = await dispatch(loginAdmin({ email: v.email, password: v.password }));
      if (loginAdmin.fulfilled.match(res)) {
        if (remember) localStorage.setItem(REMEMBER_KEY, v.email); else localStorage.removeItem(REMEMBER_KEY);
        navigate(location.state?.from?.pathname || '/', { replace: true });
      } else setLoginError(friendlyLoginError(res.payload));
      return res;
    },
  });

  if (authed) return <Navigate to={location.state?.from?.pathname || '/'} replace />;
  const loading = status === 'loading' || form.submitting;
  const shownError = loginError || (error && status === 'failed' ? friendlyLoginError(error) : '');

  return (
    <div className="login-split">
      <section className="login-hero" aria-hidden="false">
        <div className="floating-suits" aria-hidden="true">
          {['S', 'H', 'D', 'C', 'H', 'S'].map((s, i) => <span key={i} className={`fs fs-${i}`}><SuitIcon suit={s} size={28 + (i % 3) * 10} /></span>)}
        </div>
        <div className="hero-brand">
          <CrownLogo />
          <h1 className="gold-text">29 Cards Admin</h1>
          <p>Run the table. Keep every game fair.</p>
        </div>
        <CardFan cards={['JS', 'AH', 'QD', 'KC', '10H']} width={72} />
        <ul className="hero-features">
          {FEATURES.map((f) => <li key={f.text}><FontAwesomeIcon icon={f.icon} /> {f.text}</li>)}
        </ul>
      </section>
      <section className="login-side">
        <form className="login-card glass" onSubmit={form.handleSubmit} noValidate aria-label="Admin sign in">
          <h2>Welcome back</h2>
          <p className="muted">Sign in to manage the platform</p>
          {expired && <div className="notice notice-info" role="status">{SESSION_EXPIRED_TEXT}</div>}
          <TextField label="Email" f={form.field('email')} type="email" autoComplete="username" placeholder="you@company.com" maxLength={160} />
          <PasswordField label="Password" f={form.field('password')} autoComplete="current-password" maxLength={100} />
          <label className="check remember">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me on this device
          </label>
          {shownError && (
            <div className="form-error" role="alert"><FontAwesomeIcon icon={faCircleExclamation} /> {shownError}</div>
          )}
          <button className="btn btn-gold block" type="submit" disabled={loading}>
            {loading ? <><span className="btn-spinner" aria-hidden="true" /> Signing in...</> : 'Sign in'}
          </button>
        </form>
      </section>
    </div>
  );
}
