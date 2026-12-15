import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBagShopping, faBorderAll, faCoins, faCrown, faEye, faGem, faList, faPowerOff, faStar, faCartShopping, faToggleOn,
} from '@fortawesome/free-solid-svg-icons';
import { fetchStoreItems, saveStoreItem } from '../features/rewards/rewardsAdminSlice';
import rewardsAdminApi from '../api/rewardsAdminApi';
import { ItemArt, CardFaceSvg, SUITS } from '../components/store/cosmeticArt';
import { useCan } from '../components/Can';
import {
  Card, Drawer, EmptyState, FilterDropdown, LoadingSkeleton, PageHeader, SearchBar, StatCard, StatusBadge,
} from '../components/ui';

export const RARITIES = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'];
const RARITY_TONE = { COMMON: 'neutral', RARE: 'info', EPIC: 'primary', LEGENDARY: 'warning' };
const TYPE_LABEL = { CARD_BACK: 'Card back', CARD_FACE: 'Card face', SUIT_COLORS: 'Suit colours', TABLE_THEME: 'Table theme' };
const FIELDS = ['name', 'price', 'minLevel', 'rarity', 'active'];
const EMPTY_ITEM = { key: '', rarity: 'COMMON', active: true, name: '', price: 0, minLevel: 1, type: 'CARD_BACK', config: {} };
const pick = (i) => Object.fromEntries(FIELDS.map((k) => [k, i[k]]));

/** Editable copy of an item with the same validation the server applies. */
function useItemForm(item) {
  const [form, setForm] = useState(pick(item));
  useEffect(() => setForm(pick(item)), [item]);
  const dirty = FIELDS.some((k) => form[k] !== item[k]);
  const errs = {
    name: String(form.name || '').trim().length < 2 || String(form.name).trim().length > 60 ? 'Name needs 2 to 60 characters' : '',
    price: !Number.isInteger(form.price) || form.price < 0 || form.price > 10000000 ? 'Price: whole number, 0 to 10,000,000' : '',
    minLevel: !Number.isInteger(form.minLevel) || form.minLevel < 1 || form.minLevel > 1000 ? 'Level: whole number, 1 to 1000' : '',
  };
  return { form, setForm, dirty, errs, invalid: Object.values(errs).some(Boolean) };
}

function Row({ item, saving, onSave, canEdit, onOpen }) {
  const { form, setForm, dirty, errs, invalid } = useItemForm(item);
  const num = (k) => (e) => setForm({ ...form, [k]: Number(e.target.value) });
  return (
    <tr data-testid={`store-row-${item.key}`}>
      <td data-label="Item">
        <button type="button" className="item-thumb" aria-label={`Preview ${item.name}`} onClick={() => onOpen(item)}><ItemArt item={item} size={0.6} /></button>
        <code>{item.key}</code><br /><small className="muted">{TYPE_LABEL[item.type] || item.type}</small>
      </td>
      <td data-label="Name"><input disabled={!canEdit} aria-invalid={Boolean(errs.name) || undefined} maxLength={60} aria-label={`${item.key} name`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></td>
      <td data-label="Price (coins)"><input disabled={!canEdit} type="number" min="0" max="10000000" aria-invalid={Boolean(errs.price) || undefined} aria-label={`${item.key} price`} value={form.price} onChange={num('price')} style={{ width: 100 }} /></td>
      <td data-label="Min level"><input disabled={!canEdit} type="number" min="1" max="1000" aria-invalid={Boolean(errs.minLevel) || undefined} aria-label={`${item.key} level`} value={form.minLevel} onChange={num('minLevel')} style={{ width: 80 }} /></td>
      <td data-label="Rarity">
        <select disabled={!canEdit} aria-label={`${item.key} rarity`} value={form.rarity} onChange={(e) => setForm({ ...form, rarity: e.target.value })}>
          {RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </td>
      <td data-label="Enabled"><label className="check"><input disabled={!canEdit} type="checkbox" aria-label={`${item.key} active`} checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /></label></td>
      <td data-label="Bought">{item.stats ? <><b>{item.stats.purchases}</b> <small className="muted">({item.stats.coins.toLocaleString()} coins)</small></> : '-'}</td>
      <td data-label="Actions"><button type="button" className="btn btn-primary btn-sm" disabled={!canEdit || !dirty || saving || invalid} title={invalid ? Object.values(errs).find(Boolean) : undefined} onClick={() => onSave(item.key, form)}>Save</button></td>
    </tr>
  );
}

function Tile({ item, onOpen }) {
  return (
    <button type="button" className={`store-tile rarity-${item.rarity.toLowerCase()} ${item.active ? '' : 'is-off'}`} data-testid={`tile-${item.key}`} onClick={() => onOpen(item)} aria-label={`Open ${item.name}`}>
      <ItemArt item={item} />
      <span className="store-tile-name">{item.name}</span>
      <span className="store-tile-meta">
        <StatusBadge value={item.rarity} tone={RARITY_TONE[item.rarity]} />
        <span className="store-tile-price"><FontAwesomeIcon icon={faCoins} /> {item.price ? item.price.toLocaleString() : 'Free'}</span>
      </span>
      {!item.active && <span className="store-tile-off">Disabled</span>}
    </button>
  );
}

/** Large preview + details + edit form for one item. */
function PreviewDrawer({ item, canEdit, saving, onSave, onClose }) {
  const { form, setForm, dirty, errs, invalid } = useItemForm(item || EMPTY_ITEM);
  const num = (k) => (e) => setForm({ ...form, [k]: Number(e.target.value) });
  return (
    <Drawer open={Boolean(item)} title={item ? item.name : ''} onClose={onClose}>
      {item && (
        <div className="store-drawer" data-testid="store-drawer">
          <div className={`drawer-stage rarity-${item.rarity.toLowerCase()}`}>
            <ItemArt item={item} size={item.type === 'TABLE_THEME' ? 2 : 2.2} />
            {item.type === 'CARD_FACE' && (
              <div className="drawer-hand" aria-hidden="true">{['KH', 'QD', 'JC', '10S'].map((c) => <CardFaceSvg key={c} style={item.config?.style || item.config} card={c} width={60} />)}</div>
            )}
            {item.type === 'SUIT_COLORS' && <p className="muted">{Object.values(SUITS).join(' ')} as the players see them</p>}
          </div>
          <dl className="kv">
            <dt>Type</dt><dd>{TYPE_LABEL[item.type] || item.type}</dd>
            <dt>Key</dt><dd><code>{item.key}</code></dd>
            <dt>Rarity</dt><dd><StatusBadge value={item.rarity} tone={RARITY_TONE[item.rarity]} /></dd>
            <dt>Status</dt><dd><StatusBadge value={item.active ? 'Enabled' : 'Disabled'} tone={item.active ? 'success' : 'neutral'} /></dd>
            <dt>Purchases</dt><dd>{item.stats ? `${item.stats.purchases} (${item.stats.coins.toLocaleString()} coins)` : 'None yet'}</dd>
            {item.description && (<><dt>Description</dt><dd>{item.description}</dd></>)}
          </dl>
          {canEdit ? (
            <form className="form" aria-label="Edit store item" onSubmit={(e) => { e.preventDefault(); if (!invalid && dirty) onSave(item.key, form); }}>
              <label>Name<input aria-label="Item name" maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />{errs.name && <span className="field-error" role="alert">{errs.name}</span>}</label>
              <div className="grid-2">
                <label>Price (coins)<input aria-label="Item price" type="number" min="0" value={form.price} onChange={num('price')} />{errs.price && <span className="field-error" role="alert">{errs.price}</span>}</label>
                <label>Min level<input aria-label="Item level" type="number" min="1" value={form.minLevel} onChange={num('minLevel')} />{errs.minLevel && <span className="field-error" role="alert">{errs.minLevel}</span>}</label>
              </div>
              <label>Rarity<select aria-label="Item rarity" value={form.rarity} onChange={(e) => setForm({ ...form, rarity: e.target.value })}>{RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}</select></label>
              <label className="check"><input type="checkbox" aria-label="Item enabled" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Enabled in the store</label>
              <button className="btn btn-primary" disabled={!dirty || invalid || saving}>Save changes</button>
            </form>
          ) : <p className="muted">You can view this item but not change it.</p>}
        </div>
      )}
    </Drawer>
  );
}

/** Cosmetic store catalog: SVG previews, grid / table views, filters, stats and an edit drawer (settings.edit; saves are audit logged). */
export default function StoreCatalog() {
  const dispatch = useDispatch();
  const canEdit = useCan('settings.edit');
  const { storeItems, storeStatus, storeSaving } = useSelector((s) => s.rewards);
  const [stats, setStats] = useState(null);
  const [view, setView] = useState('grid');
  const [type, setType] = useState('');
  const [rarity, setRarity] = useState('');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [openKey, setOpenKey] = useState(null);
  useEffect(() => { dispatch(fetchStoreItems()); }, [dispatch]);
  useEffect(() => {
    let alive = true;
    rewardsAdminApi.storeStats?.().then((r) => { if (alive) setStats(r?.data || null); }).catch(() => {});
    return () => { alive = false; };
  }, [storeSaving]);

  const items = useMemo(() => storeItems.map((i) => ({ ...i, stats: stats?.items?.[i.key] || null })), [storeItems, stats]);
  const save = async (key, patch) => {
    const r = await dispatch(saveStoreItem({ key, patch }));
    if (saveStoreItem.fulfilled.match(r)) toast.success('Store item saved');
  };
  const types = [...new Set(items.map((i) => i.type))];
  const needle = q.trim().toLowerCase();
  const shown = items.filter((i) => (!type || i.type === type) && (!rarity || i.rarity === rarity)
    && (!status || (status === 'enabled') === i.active) && (!needle || `${i.name} ${i.key}`.toLowerCase().includes(needle)));
  const enabled = items.filter((i) => i.active).length;
  const perRarity = (r) => items.filter((i) => i.rarity === r).length;
  const open = items.find((i) => i.key === openKey) || null;

  return (
    <>
      <PageHeader title="Store catalog" subtitle="Price, unlock level, rarity and availability of cosmetic items: card backs, card faces, suit colours and table themes."
        actions={(
          <div className="view-toggle" role="group" aria-label="View">
            <button type="button" className={`btn btn-sm ${view === 'grid' ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={view === 'grid'} onClick={() => setView('grid')}><FontAwesomeIcon icon={faBorderAll} /> Grid view</button>
            <button type="button" className={`btn btn-sm ${view === 'table' ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={view === 'table'} onClick={() => setView('table')}><FontAwesomeIcon icon={faList} /> Table view</button>
          </div>
        )} />
      <div className="stat-grid" data-testid="store-stats">
        <StatCard label="Items" value={items.length} icon={faBagShopping} tone="indigo" />
        <StatCard label="Enabled" value={enabled} icon={faToggleOn} tone="green" hint={`${items.length - enabled} disabled`} />
        <StatCard label="Common / Rare" value={`${perRarity('COMMON')} / ${perRarity('RARE')}`} icon={faStar} tone="primary" />
        <StatCard label="Epic" value={perRarity('EPIC')} icon={faGem} tone="violet" />
        <StatCard label="Legendary" value={perRarity('LEGENDARY')} icon={faCrown} tone="amber" />
        {stats && <StatCard label="Purchases" value={stats.purchases} icon={faCartShopping} tone="green" hint={`${stats.coins.toLocaleString()} coins spent`} />}
      </div>
      {storeStatus === 'loading' && !items.length ? <Card><LoadingSkeleton lines={6} /></Card> : (
        <Card title={`${shown.length} items`}
          actions={(
            <>
              <SearchBar value={q} onChange={setQ} placeholder="Search items" />
              <FilterDropdown label="Type filter" value={type} onChange={setType} allLabel="All types" options={types.map((t) => ({ value: t, label: TYPE_LABEL[t] || t }))} />
              <FilterDropdown label="Rarity filter" value={rarity} onChange={setRarity} allLabel="All rarities" options={RARITIES} />
              <FilterDropdown label="Status filter" value={status} onChange={setStatus} allLabel="Any status" options={[{ value: 'enabled', label: 'Enabled' }, { value: 'disabled', label: 'Disabled' }]} />
            </>
          )}>
          {shown.length === 0 ? (
            <EmptyState icon={faBagShopping} title="No store items" message={items.length ? 'No item matches these filters.' : 'Run the seed to create the catalog.'} />
          ) : view === 'grid' ? (
            <div className="store-grid" data-testid="store-grid">{shown.map((i) => <Tile key={i.key} item={i} onOpen={(it) => setOpenKey(it.key)} />)}</div>
          ) : (
            <div className="table-wrap">
              <table className="table stack">
                <thead><tr><th>Item</th><th>Name</th><th>Price (coins)</th><th>Min level</th><th>Rarity</th><th>Enabled</th><th>Bought</th><th /></tr></thead>
                <tbody>{shown.map((a) => <Row key={a.key} item={a} canEdit={canEdit} saving={storeSaving === a.key} onSave={save} onOpen={(it) => setOpenKey(it.key)} />)}</tbody>
              </table>
            </div>
          )}
          <p className="muted" style={{ marginTop: 12 }}>
            {RARITIES.map((r) => <span key={r}><StatusBadge value={r} tone={RARITY_TONE[r]} />{' '}</span>)}
            <FontAwesomeIcon icon={faEye} /> Click an item for a large preview.
            {!canEdit && <> <FontAwesomeIcon icon={faPowerOff} /> View only.</>}
          </p>
        </Card>
      )}
      <PreviewDrawer item={open} canEdit={canEdit} saving={storeSaving === openKey} onSave={save} onClose={() => setOpenKey(null)} />
    </>
  );
}
