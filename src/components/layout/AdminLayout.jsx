import { useCallback, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export const SIDEBAR_KEY = 'admin29.sidebarCollapsed';

const readCollapsed = () => {
  try {
    const v = localStorage.getItem(SIDEBAR_KEY);
    if (v !== null) return v === 'true';
  } catch { /* storage unavailable */ }
  return typeof window !== 'undefined' && window.innerWidth < 1024 && window.innerWidth >= 768;
};

/** Shell: sidebar (collapsible, persisted), header and routed content. Mobile uses a slide-out drawer. */
export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  const toggleCollapse = useCallback(() => {
    setCollapsed((c) => {
      try { localStorage.setItem(SIDEBAR_KEY, String(!c)); } catch { /* storage unavailable */ }
      return !c;
    });
  }, []);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const h = (e) => e.key === 'Escape' && setMobileOpen(false);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [mobileOpen]);

  return (
    <div className={`shell ${collapsed ? 'collapsed' : ''}`} data-testid="admin-shell">
      <Sidebar collapsed={collapsed} onToggleCollapse={toggleCollapse} mobileOpen={mobileOpen} onCloseMobile={closeMobile} />
      {mobileOpen && <div className="scrim" data-testid="scrim" onClick={closeMobile} />}
      <div className="main">
        <Header onOpenMenu={() => setMobileOpen(true)} />
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
