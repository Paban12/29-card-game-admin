import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeart } from '@fortawesome/free-solid-svg-icons';
import { loginAdmin, selectIsAuthenticated } from '../features/adminAuth/adminAuthSlice';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { status, error } = useSelector((s) => s.adminAuth);
  const authed = useSelector(selectIsAuthenticated);

  if (authed) return <Navigate to={location.state?.from?.pathname || '/'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginAdmin({ email: email.trim(), password }));
    if (loginAdmin.fulfilled.match(res)) {
      toast.success('Welcome back');
      navigate(location.state?.from?.pathname || '/', { replace: true });
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <span className="login-logo"><FontAwesomeIcon icon={faHeart} /></span>
        <h1>29 Cards Admin</h1>
        <p className="muted">Sign in to manage the platform</p>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && status === 'failed' && <div className="form-error" role="alert">{error}</div>}
        <button className="btn btn-primary block" type="submit" disabled={status === 'loading'}>
          {status === 'loading' ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
