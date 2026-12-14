import { Link } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';

/** items: [{label, to?}]; the last item is the current page. */
export default function Breadcrumb({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumb">
        {items.map((it, i) => (
          <li key={`${it.label}-${i}`}>
            {it.to && i < items.length - 1 ? <Link to={it.to}>{it.label}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined}>{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Toasts use the default react-toastify classes (never animate .Toastify__toast itself); the skin lives in the design-system SCSS. */
export function ToastNotification() {
  return <ToastContainer position="top-right" autoClose={3500} newestOnTop closeOnClick pauseOnHover />;
}
