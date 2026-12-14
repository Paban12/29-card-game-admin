import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectIsAuthenticated } from '../features/adminAuth/adminAuthSlice';
import { useCan } from './Can';

export default function ProtectedRoute({ permission, children }) {
  const authed = useSelector(selectIsAuthenticated);
  const allowed = useCan(permission);
  const location = useLocation();
  if (!authed) return <Navigate to="/login" replace state={{ from: location }} />;
  if (permission && !allowed) {
    return (
      <div className="empty-state" role="alert">
        <h2>Access denied</h2>
        <p>You do not have the <code>{Array.isArray(permission) ? permission.join(' / ') : permission}</code> permission.</p>
      </div>
    );
  }
  return children;
}
