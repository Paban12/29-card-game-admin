import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBagShopping, faBorderAll, faCoins, faCrown, faEye, faGem, faImages, faList, faPowerOff, faStar, faCartShopping, faToggleOn, faArrowLeft,
} from '@fortawesome/free-solid-svg-icons';
import { fetchStoreItems, saveStoreItem } from '../features/rewards/rewardsAdminSlice';
import rewardsAdminApi from '../api/rewardsAdminApi';
import { ItemArt, CardFaceSvg, CardBackSvg, SUITS } from '../components/store/cosmeticArt';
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

/** NEW / POPULAR / HOT tag stored in the catalog (config.badge). */
function TagBadge({ item }) {
  const badge = item.config?.badge;
  if (!badge) return null;
  return <span className={`item-tag item-tag--${String(badge).toLowerCase()}`} data-testid={`badge-${item.key}`}>{badge}</span>;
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
      <TagBadge item={item} />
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
            {item.type === 'CARD_FACE' && item.config?.strip && <img className="drawer-strip" src={item.config.strip} alt={`${item.name} 7 to ace`} />}
            {item.type === 'CARD_FACE' && !item.config?.strip && (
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

const SHOWCASE_TYPES = ['CARD_BACK', 'CARD_FACE', 'TABLE_THEME'];
const SHOWCASE_TITLE = { CARD_BACK: 'Card backs', CARD_FACE: 'Card faces', TABLE_THEME: 'Table themes' };
const REVERSE_RARITIES = [...RARITIES].reverse();
const FLIP_BACK = { primary: '#9f1239', secondary: '#fcd34d', pattern: 'diamonds' };

/** One big gallery tile. Card backs and faces flip on hover to show the other side; themes lift. */
function ShowcaseTile({ item, onOpen }) {
  const flips = item.type === 'CARD_BACK' || item.type === 'CARD_FACE';
  const other = item.type === 'CARD_BACK' ? <CardFaceSvg style="classic" card="AS" width={105} /> : <CardBackSvg config={FLIP_BACK} width={105} />;
  return (
    <button type="button" className={`showcase-tile rarity-${item.rarity.toLowerCase()} ${item.active ? '' : 'is-off'}`} data-testid={`showcase-${item.key}`} onClick={() => onOpen(item)} aria-label={`Open ${item.name}`}>
      {flips ? (
        <span className="flip"><span className="flip-in"><span className="flip-front"><ItemArt item={item} size={1.5} /></span><span className="flip-back" aria-hidden="true">{other}</span></span></span>
      ) : <ItemArt item={item} size={1.5} />}
      <span className="store-tile-name">{item.name}</span>
      <span className="store-tile-meta"><StatusBadge value={item.rarity} tone={RARITY_TONE[item.rarity]} /><span className="store-tile-price"><FontAwesomeIcon icon={faCoins} /> {item.price ? item.price.toLocaleString() : 'Free'} <small className="muted">Lv {item.minLevel}</small></span></span>
    </button>
  );
}

/** Big gallery of card backs, faces and table themes grouped by rarity (legendary first). */
function Showcase({ items, onOpen }) {
  return (
    <div className="showcase" data-testid="showcase">
      {SHOWCASE_TYPES.map((t) => {
        const ofType = items.filter((i) => i.type === t);
        if (!ofType.length) return null;
        return (
          <section key={t} className="showcase-section" aria-label={SHOWCASE_TITLE[t]}>
            <h3>{SHOWCASE_TITLE[t]} <small className="muted">{ofType.length}</small></h3>
            {REVERSE_RARITIES.map((r) => {
              const group = ofType.filter((i) => i.rarity === r);
              if (!group.length) return null;
              return (
                <div key={r} className="showcase-group" data-testid={`showcase-${t}-${r}`}>
                  <h4><StatusBadge value={r} tone={RARITY_TONE[r]} /> <small className="muted">{group.length}</small></h4>
                  <div className="showcase-grid">{group.map((i) => <ShowcaseTile key={i.key} item={i} onOpen={onOpen} />)}</div>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}


const CATEGORIES = [
  { type: 'CARD_BACK', title: 'Card Back', plural: 'Card backs' },
  { type: 'CARD_FACE', title: 'Card Front', plural: 'Card fronts' },
  { type: 'TABLE_THEME', title: 'Table Theme', plural: 'Table themes' },
];
const STRIP_SIZE = 8;
const SUIT_CHIPS = [['S', 'Spade', 'spades', '\u2660', '#111827', 'Black'], ['H', 'Heart', 'hearts', '\u2665', '#dc2626', 'Red'], ['C', 'Club', 'clubs', '\u2663', '#16a34a', 'Green'], ['D', 'Diamond', 'diamonds', '\u2666', '#2563eb', 'Blue']];
const COLOUR_NAME = { '#111827': 'Black', '#dc2626': 'Red', '#16a34a': 'Green', '#2563eb': 'Blue' };

/** Left banner of a category row: crown, title with the real item count and a small card fan or table. */
function CategoryBanner({ category, count }) {
  return (
    <div className={`cat-banner cat-banner--${category.type.toLowerCase()}`}>
      <FontAwesomeIcon icon={faCrown} className="cat-banner-crown" />
      <div className="cat-banner-art" aria-hidden="true">
        {category.type === 'TABLE_THEME' ? <span className="cat-table" /> : (
          <span className="cat-fan"><i /><i /><i /><i /></span>
        )}
      </div>
      <h3>{category.title}</h3>
      <p>({count} items)</p>
    </div>
  );
}

function StripTile({ item, onOpen }) {
  return (
    <button type="button" className={`strip-tile rarity-${item.rarity.toLowerCase()} ${item.active ? '' : 'is-off'}`} data-testid={`strip-${item.key}`} onClick={() => onOpen(item)} aria-label={`Open ${item.name}`}>
      <TagBadge item={item} />
      <ItemArt item={item} size={item.type === 'TABLE_THEME' ? 0.7 : 0.6} glow={false} />
      <span className="strip-name">{item.name}</span>
      <StatusBadge value={item.rarity} tone={RARITY_TONE[item.rarity]} />
      <span className="strip-price"><FontAwesomeIcon icon={faCoins} /> {item.price ? item.price.toLocaleString() : 'Free'}</span>
    </button>
  );
}

function CategoryRow({ category, total, shown, onViewAll, onOpen }) {
  return (
    <section className="cat-row" data-testid={`category-${category.type}`} aria-label={category.title}>
      <CategoryBanner category={category} count={total} />
      <div className="cat-strip" data-testid={`strip-${category.type}`}>
        {shown.slice(0, STRIP_SIZE).map((i) => <StripTile key={i.key} item={i} onOpen={onOpen} />)}
        {!shown.length && <p className="muted cat-empty">No {category.plural.toLowerCase()} match these filters.</p>}
      </div>
      <button type="button" className="cat-viewall" data-testid={`view-all-${category.type}`} onClick={onViewAll} aria-label={`View all ${category.plural.toLowerCase()}`}>View All</button>
    </section>
  );
}

/** Footer bar: the four suits with the colours of the real suit-colour items. */
function SuitBar({ items, suit, onOpen }) {
  const schemes = items.filter((i) => i.type === 'SUIT_COLORS');
  const main = schemes.find((s) => new Set(['hearts', 'diamonds', 'clubs', 'spades'].map((k) => s.config?.[k])).size === 4) || schemes[0];
  return (
    <div className="suit-bar" data-testid="suit-bar">
      <span className="suit-bar-title"><span aria-hidden="true">{SUITS.S}</span> 4 Suit Colors Available</span>
      <div className="suit-chips">
        {SUIT_CHIPS.map(([k, name, field, glyph, fallback]) => {
          const c = main?.config?.[field] || fallback;
          return (
            <span key={k} className={`suit-chip ${suit && suit !== k ? 'is-dim' : ''}`} data-testid={`suit-chip-${k}`}>
              <b style={{ color: c }} aria-hidden="true">{glyph}</b> {name} <small>({COLOUR_NAME[c.toLowerCase()] || c})</small>
            </span>
          );
        })}
      </div>
      {schemes.length > 0 && (
        <span className="suit-schemes">
          {schemes.map((s) => <button key={s.key} type="button" className="btn btn-ghost btn-sm" onClick={() => onOpen(s)}>{s.name}</button>)}
        </span>
      )}
    </div>
  );
}

/** Cosmetic store: three category rows (card back, card front, table theme) with a View All list for each. Prices, levels, rarity and availability are edited here (settings.edit; saves are audit logged). */
export default function StoreCatalog() {
  const dispatch = useDispatch();
  const canEdit = useCan('settings.edit');
  const { storeItems, storeStatus, storeSaving } = useSelector((s) => s.rewards);
  const [stats, setStats] = useState(null);
  const [view, setView] = useState('grid');
  const [category, setCategory] = useState(null); // null = the three rows, a type = its full list, 'ALL' = every item
  const [type, setType] = useState('');
  const [rarity, setRarity] = useState('');
  const [status, setStatus] = useState('');
  const [suit, setSuit] = useState('');
  const [q, setQ] = useState('');
  const [openKey, setOpenKey] = useState(null);
  useEffect(() => { dispatch(fetchStoreItems()); }, [dispatch]);
  useEffect(() => {
    let alive = true;
    rewardsAdminApi.storeStats?.().then((r) => { if (alive) setStats(r?.data || null); }).catch(() => { });
    return () => { alive = false; };
  }, [storeSaving]);

  const items = useMemo(() => storeItems.map((i) => ({ ...i, stats: stats?.items?.[i.key] || null })), [storeItems, stats]);
  console.log('StoreCatalog items:', items);
  const save = async (key, patch) => {
    const r = await dispatch(saveStoreItem({ key, patch }));
    if (saveStoreItem.fulfilled.match(r)) toast.success('Store item saved');
  };
  const types = [...new Set(items.map((i) => i.type))];
  const needle = q.trim().toLowerCase();
  const matches = (i) => (!rarity || i.rarity === rarity) && (!status || (status === 'enabled') === i.active) && (!needle || `${i.name} ${i.key}`.toLowerCase().includes(needle));
  const shown = items.filter((i) => matches(i) && (!type || i.type === type) && (!category || category === 'ALL' || i.type === category));
  const enabled = items.filter((i) => i.active).length;
  const perRarity = (r) => items.filter((i) => i.rarity === r).length;
  const open = items.find((i) => i.key === openKey) || null;
  const current = CATEGORIES.find((c) => c.type === category);
  const setCat = (c) => { setCategory(c); setType(''); };

  const filters = (
    <>
      <SearchBar value={q} onChange={setQ} placeholder="Search themes..." />
      {category === 'ALL' && <FilterDropdown label="Type filter" value={type} onChange={setType} allLabel="All types" options={types.map((t) => ({ value: t, label: TYPE_LABEL[t] || t }))} />}
      <FilterDropdown label="Rarity filter" value={rarity} onChange={setRarity} allLabel="All rarities" options={RARITIES} />
      <FilterDropdown label="Status filter" value={status} onChange={setStatus} allLabel="Any status" options={[{ value: 'enabled', label: 'Enabled' }, { value: 'disabled', label: 'Disabled' }]} />
      {!category && <FilterDropdown label="Suit filter" value={suit} onChange={setSuit} allLabel="All suits" options={SUIT_CHIPS.map(([k, name]) => ({ value: k, label: name }))} />}
    </>
  );

  const stat = (
    <div className="stat-grid" data-testid="store-stats">
      <StatCard label="Items" value={items.length} icon={faBagShopping} tone="indigo" />
      <StatCard label="Enabled" value={enabled} icon={faToggleOn} tone="green" hint={`${items.length - enabled} disabled`} />
      <StatCard label="Common" value={perRarity('COMMON')} icon={faStar} tone="primary" />
      <StatCard label="Rare" value={perRarity('RARE')} icon={faStar} tone="indigo" />
      <StatCard label="Epic" value={perRarity('EPIC')} icon={faGem} tone="violet" />
      <StatCard label="Legendary" value={perRarity('LEGENDARY')} icon={faCrown} tone="amber" />
      {stats && <StatCard label="Purchases" value={stats.purchases} icon={faCartShopping} tone="green" hint={`${stats.coins.toLocaleString()} coins spent`} />}
    </div>
  );

  const drawer = <PreviewDrawer item={open} canEdit={canEdit} saving={storeSaving === openKey} onSave={save} onClose={() => setOpenKey(null)} />;
  const loading = storeStatus === 'loading' && !items.length;

  if (!category) {
    return (
      <>
        <PageHeader title="Card Themes" subtitle="Browse and customize card back, card front and table themes"
          actions={<button type="button" className="btn btn-ghost btn-sm" onClick={() => setCat('ALL')}><FontAwesomeIcon icon={faList} /> All items</button>} />
        <div className="store-toolbar" data-testid="store-toolbar">{filters}</div>
        {stat}
        {loading ? <Card><LoadingSkeleton lines={6} /></Card> : !items.length ? (
          <Card><EmptyState icon={faBagShopping} title="No store items" message="Run the seed to create the catalog." /></Card>
        ) : (
          <div className="cat-rows" data-testid="category-rows">
            {CATEGORIES.map((c) => (
              <CategoryRow key={c.type} category={c} total={items.filter((i) => i.type === c.type).length} shown={items.filter((i) => i.type === c.type && matches(i))}
                onViewAll={() => setCat(c.type)} onOpen={(it) => setOpenKey(it.key)} />
            ))}
          </div>
        )}
        <SuitBar items={items} suit={suit} onOpen={(it) => setOpenKey(it.key)} />
        {drawer}
      </>
    );
  }

  return (
    <>
      <PageHeader title={current ? current.plural : 'All store items'} subtitle="Price, unlock level, rarity and availability. Click an item for a large preview."
        actions={(
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCat(null)}><FontAwesomeIcon icon={faArrowLeft} /> Back to Card Themes</button>
            <div className="view-toggle" role="group" aria-label="View">
              <button type="button" className={`btn btn-sm ${view === 'grid' ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={view === 'grid'} onClick={() => setView('grid')}><FontAwesomeIcon icon={faBorderAll} /> Grid view</button>
              <button type="button" className={`btn btn-sm ${view === 'table' ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={view === 'table'} onClick={() => setView('table')}><FontAwesomeIcon icon={faList} /> Table view</button>
              <button type="button" className={`btn btn-sm ${view === 'showcase' ? 'btn-primary' : 'btn-ghost'}`} aria-pressed={view === 'showcase'} onClick={() => setView('showcase')}><FontAwesomeIcon icon={faImages} /> Showcase</button>
            </div>
          </>
        )} />
      {stat}
      {loading ? <Card><LoadingSkeleton lines={6} /></Card> : (
        <Card title={`${shown.length} items`} actions={filters}>
          {shown.length === 0 ? (
            <EmptyState icon={faBagShopping} title="No store items" message={items.length ? 'No item matches these filters.' : 'Run the seed to create the catalog.'} />
          ) : view === 'showcase' ? (
            <Showcase items={shown} onOpen={(it) => setOpenKey(it.key)} />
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
      {drawer}
    </>
  );
}
