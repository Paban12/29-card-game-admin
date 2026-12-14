import { useSelector } from 'react-redux';
import { selectCan } from '../features/adminAuth/adminAuthSlice';

/** Hook: does the signed-in admin hold the permission (or any of an array)? */
export const useCan = (permission) =>
  useSelector((s) =>
    Array.isArray(permission) ? permission.some((p) => selectCan(s, p)) : selectCan(s, permission)
  );

/** Renders children only when the admin holds `permission`. */
export default function Can({ permission, fallback = null, children }) {
  const allowed = useCan(permission);
  return allowed ? children : fallback;
}
