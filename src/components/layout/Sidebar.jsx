import { useEffect, useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faAnglesLeft, faAnglesRight, faChevronRight, faHeart } from '@fortawesome/free-solid-svg-icons';
import { selectCan } from '../../features/adminAuth/adminAuthSlice';
import { NAV } from './navConfig';

const isChildActive = (to, pathname, search) => {
  const [path, query = ''] = to.split('?');
  return pathname === path && (search || '') === (query ? `?${query}` : '');
};

function Item({ item, collapsed, onNavigate }) {
  const { pathname, search } = useLocation();
  const hasChildren = Boolean(item.children?.length);
  const onRoute = item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);
  const [open, setOpen] = useState(onRoute);
  useEffect(() => { if (onRoute) setOpen(true); }, [onRoute]);

  if (!hasChildren) {
    return (
      <NavLink to={item.to} end={item.end} onClick={onNavigate} title={collapsed ? item.label : undefined}
        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
        <FontAwesomeIcon icon={item.icon} fixedWidth /> <span className="nav-label">{item.label}</span>
      </NavLink>
    );
  }
  const expanded = open && !collapsed;
  return (
    <div className="nav-group">
      <NavLink to={item.to} end onClick={(e) => {
        if (collapsed) { onNavigate(); return; }
        if (onRoute && open) { e.preventDefault(); setOpen(false); } else setOpen(true);
      }} title={collapsed ? item.label : undefined} aria-expanded={expanded}
      className={() => `nav-item nav-parent ${onRoute ? 'active' : ''}`}>
        <FontAwesomeIcon icon={item.icon} fixedWidth /> <span className="nav-label">{item.label}</span>
        <FontAwesomeIcon icon={faChevronRight} className="chev" />
      </NavLink>
      {expanded && (
        <div className="submenu">
          {item.children.map((c) => (
            <NavLink key={c.to} to={c.to} onClick={onNavigate} className={() => `nav-item ${isChildActive(c.to, pathname, search) ? 'active' : ''}`}>
              <span className="nav-label">{c.label}</span>
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

/** Dark navy sidebar: 260px, collapses to a 76px icon rail, slides out as a drawer on mobile. */
export default function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const auth = useSelector((s) => s.adminAuth);
  const items = useMemo(() => NAV.filter((n) => selectCan({ adminAuth: auth }, n.permission)), [auth]);
  return (
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Primary" data-testid="sidebar">
      <div className="brand"><span className="logo"><FontAwesomeIcon icon={faHeart} /></span><span>29 Cards Admin</span></div>
      <nav aria-label="Main navigation">
        {items.map((n) => <Item key={n.to} item={n} collapsed={collapsed} onNavigate={onCloseMobile} />)}
      </nav>
      <button type="button" className="collapse-btn" onClick={onToggleCollapse} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-pressed={collapsed}>
        <FontAwesomeIcon icon={collapsed ? faAnglesRight : faAnglesLeft} fixedWidth /> <span>Collapse</span>
      </button>
    </aside>
  );
}
