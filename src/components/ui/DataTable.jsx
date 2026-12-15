import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faChevronLeft, faChevronRight, faSort, faSortUp, faSortDown, faMagnifyingGlass, faXmark, faEllipsisVertical, faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { Dropdown, MenuItem } from './Overlays';
import { EmptyState } from './Primitives';

export function SearchBar({ value, onChange, placeholder = 'Search...', delay = 350 }) {
  const [local, setLocal] = useState(value || '');
  useEffect(() => setLocal(value || ''), [value]);
  useEffect(() => {
    const t = setTimeout(() => local !== (value || '') && onChange(local), delay);
    return () => clearTimeout(t);
  }, [local]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="search-bar">
      <FontAwesomeIcon icon={faMagnifyingGlass} />
      <input type="search" value={local} placeholder={placeholder} onChange={(e) => setLocal(e.target.value)} aria-label={placeholder} />
      {local && (
        <button type="button" className="icon-btn search-clear" aria-label="Clear search" onClick={() => { setLocal(''); onChange(''); }}>
          <FontAwesomeIcon icon={faXmark} />
        </button>
      )}
    </div>
  );
}
export const SearchInput = SearchBar;

/** options: strings or {value,label}. */
export function FilterDropdown({ label, value, onChange, options = [], allLabel }) {
  return (
    <span className="filter-dropdown">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {allLabel !== undefined && <option value="">{allLabel}</option>}
        {options.map((o) => {
          const opt = typeof o === 'object' ? o : { value: o, label: o };
          return <option key={opt.value} value={opt.value}>{opt.label}</option>;
        })}
      </select>
    </span>
  );
}

export function Pagination({ meta, onPage }) {
  if (!meta) return null;
  const { page = 1, limit = 10, total = 0 } = meta;
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="muted">{total} result{total === 1 ? '' : 's'} - page {page} of {pages}</span>
      <div>
        <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <FontAwesomeIcon icon={faChevronLeft} />
        </button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <FontAwesomeIcon icon={faChevronRight} />
        </button>
      </div>
    </nav>
  );
}

/**
 * columns: [{key,label,sortable,render(row)}]; sort: "field" or "-field".
 * rowActions(row) -> [{label, icon, onClick, danger, hidden}] renders a kebab menu.
 * On mobile the table becomes a stack of cards (CSS, cells carry data-label).
 */
export function DataTable({
  columns, rows = [], loading, error, sort, onSort, onRowClick, empty = 'No data found', rowActions, meta, onPage, onRetry,
}) {
  const field = sort?.replace(/^-/, '');
  const desc = sort?.startsWith('-');
  const colCount = columns.length + (rowActions ? 1 : 0);
  let body;
  if (loading) {
    body = [0, 1, 2, 3, 4].map((i) => (
      <tr key={`sk${i}`} aria-hidden="true"><td colSpan={colCount}><span className="skeleton line" /></td></tr>
    ));
  } else if (error) {
    body = (
      <tr><td colSpan={colCount}>
        <EmptyState icon={faTriangleExclamation} title="Could not load data" message={error}
          action={onRetry && <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>Retry</button>} />
      </td></tr>
    );
  } else if (rows.length === 0) {
    body = <tr><td colSpan={colCount} className="muted center"><EmptyState cards={['AS', 'KH', 'QD']} title={empty} /></td></tr>;
  } else {
    body = rows.map((r, i) => {
      const actions = rowActions ? rowActions(r).filter((a) => !a.hidden) : [];
      return (
        <tr key={r.id || r.gameId || i} className={onRowClick ? 'clickable' : ''} onClick={onRowClick ? () => onRowClick(r) : undefined}>
          {columns.map((c) => <td key={c.key} data-label={c.label}>{c.render ? c.render(r) : r[c.key] ?? '-'}</td>)}
          {rowActions && (
            <td className="row-actions" data-label="Actions" onClick={(e) => e.stopPropagation()}>
              {actions.length > 0 && (
                <Dropdown label="Row actions" trigger={({ toggle }) => (
                  <button type="button" className="icon-btn" aria-label="Row actions" aria-haspopup="menu" onClick={toggle}><FontAwesomeIcon icon={faEllipsisVertical} /></button>
                )}>
                  {actions.map((a) => <MenuItem key={a.label} icon={a.icon} danger={a.danger} onClick={a.onClick}>{a.label}</MenuItem>)}
                </Dropdown>
              )}
            </td>
          )}
        </tr>
      );
    });
  }
  return (
    <>
      <div className="table-wrap">
        <table className="table stack">
          <thead>
            <tr>
              {columns.map((c) => {
                const sortable = c.sortable && onSort;
                const active = field === c.key;
                const toggle = () => onSort(active && !desc ? `-${c.key}` : c.key);
                return (
                  <th key={c.key} className={c.sortable ? 'sortable' : ''} scope="col"
                    aria-sort={c.sortable && active ? (desc ? 'descending' : 'ascending') : undefined}
                    tabIndex={sortable ? 0 : undefined}
                    onClick={sortable ? toggle : undefined}
                    onKeyDown={sortable ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle()) : undefined}>
                    {c.label}
                    {c.sortable && <FontAwesomeIcon icon={active ? (desc ? faSortDown : faSortUp) : faSort} className="sort-icon" />}
                  </th>
                );
              })}
              {rowActions && <th scope="col"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>{body}</tbody>
        </table>
      </div>
      {meta && onPage && <Pagination meta={meta} onPage={onPage} />}
    </>
  );
}
