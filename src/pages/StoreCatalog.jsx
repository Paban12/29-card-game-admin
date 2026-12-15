import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { faBagShopping } from '@fortawesome/free-solid-svg-icons';
import { fetchStoreItems, saveStoreItem } from '../features/rewards/rewardsAdminSlice';
import {
  Card, EmptyState, FilterDropdown, LoadingSkeleton, PageHeader, StatusBadge,
} from '../components/ui';

const RARITIES = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'];
const RARITY_TONE = { COMMON: 'neutral', RARE: 'info', EPIC: 'primary', LEGENDARY: 'warning' };
const FIELDS = ['name', 'price', 'minLevel', 'rarity', 'active'];

function Row({ item, saving, onSave }) {
  const pick = (i) => Object.fromEntries(FIELDS.map((k) => [k, i[k]]));
  const [form, setForm] = useState(pick(item));
  useEffect(() => setForm(pick(item)), [item]);
  const dirty = FIELDS.some((k) => form[k] !== item[k]);
  const num = (k) => (e) => setForm({ ...form, [k]: Number(e.target.value) });
  const errs = {
    name: String(form.name || '').trim().length < 2 ? 'Name needs 2 to 60 characters' : String(form.name).trim().length > 60 ? 'Name needs 2 to 60 characters' : '',
    price: !Number.isInteger(form.price) || form.price < 0 || form.price > 10000000 ? 'Price: whole number, 0 to 10,000,000' : '',
    minLevel: !Number.isInteger(form.minLevel) || form.minLevel < 1 || form.minLevel > 1000 ? 'Level: whole number, 1 to 1000' : '',
  };
  const invalid = Object.values(errs).some(Boolean);
  return (
    <tr data-testid={`store-row-${item.key}`}>
      <td data-label="Item"><code>{item.key}</code><br /><small className="muted">{item.type}</small></td>
      <td data-label="Name"><input aria-invalid={Boolean(errs.name) || undefined} maxLength={60} aria-label={`${item.key} name`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></td>
      <td data-label="Price (coins)"><input type="number" min="0" max="10000000" aria-invalid={Boolean(errs.price) || undefined} aria-label={`${item.key} price`} value={form.price} onChange={num('price')} style={{ width: 100 }} /></td>
      <td data-label="Min level"><input type="number" min="1" max="1000" aria-invalid={Boolean(errs.minLevel) || undefined} aria-label={`${item.key} level`} value={form.minLevel} onChange={num('minLevel')} style={{ width: 80 }} /></td>
      <td data-label="Rarity">
        <select aria-label={`${item.key} rarity`} value={form.rarity} onChange={(e) => setForm({ ...form, rarity: e.target.value })}>
          {RARITIES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </td>
      <td data-label="Enabled"><label className="check"><input type="checkbox" aria-label={`${item.key} active`} checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /></label></td>
      <td data-label="Actions"><button type="button" className="btn btn-primary btn-sm" disabled={!dirty || saving || invalid} title={invalid ? Object.values(errs).find(Boolean) : undefined} onClick={() => onSave(item.key, form)}>Save</button></td>
    </tr>
  );
}

/** Cosmetic store catalog: card backs, faces and suit colours (route gated by settings.edit; every save is audit logged). */
export default function StoreCatalog() {
  const dispatch = useDispatch();
  const { storeItems, storeStatus, storeSaving } = useSelector((s) => s.rewards);
  const [type, setType] = useState('');
  const [rarity, setRarity] = useState('');
  useEffect(() => { dispatch(fetchStoreItems()); }, [dispatch]);
  const save = async (key, patch) => {
    const r = await dispatch(saveStoreItem({ key, patch }));
    if (saveStoreItem.fulfilled.match(r)) toast.success('Store item saved');
  };
  const types = [...new Set(storeItems.map((i) => i.type))];
  const shown = storeItems.filter((i) => (!type || i.type === type) && (!rarity || i.rarity === rarity));
  const enabled = storeItems.filter((i) => i.active).length;
  return (
    <>
      <PageHeader title="Store catalog" subtitle="Price, unlock level, rarity and availability of cosmetic items. Includes card backs, card faces, suit colours and the premium table themes (built-in table themes are managed in the game server)."
        actions={<><StatusBadge value={`${enabled} enabled`} tone="success" /><StatusBadge value={`${storeItems.length - enabled} disabled`} tone="neutral" /></>} />
      {storeStatus === 'loading' && !storeItems.length ? <Card><LoadingSkeleton lines={6} /></Card> : (
        <Card title={`${shown.length} items`}
          actions={<>{types.length > 1 && <FilterDropdown label="Type filter" value={type} onChange={setType} allLabel="All types" options={types} />}<FilterDropdown label="Rarity filter" value={rarity} onChange={setRarity} allLabel="All rarities" options={RARITIES} /></>}>
          {shown.length === 0 ? (
            <EmptyState icon={faBagShopping} title="No store items" message="Run the seed to create the catalog." />
          ) : (
            <>
              <div className="table-wrap">
                <table className="table stack">
                  <thead><tr><th>Item</th><th>Name</th><th>Price (coins)</th><th>Min level</th><th>Rarity</th><th>Enabled</th><th /></tr></thead>
                  <tbody>{shown.map((a) => <Row key={a.key} item={a} saving={storeSaving === a.key} onSave={save} />)}</tbody>
                </table>
              </div>
              <p className="muted" style={{ marginTop: 12 }}>
                {RARITIES.map((r) => <span key={r}><StatusBadge value={r} tone={RARITY_TONE[r]} />{' '}</span>)}
              </p>
            </>
          )}
        </Card>
      )}
    </>
  );
}
