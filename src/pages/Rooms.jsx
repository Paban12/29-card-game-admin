import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { faEye, faBan, faPowerOff } from '@fortawesome/free-solid-svg-icons';
import { clearSelectedRoom, fetchRooms, roomAction } from '../features/rooms/roomsSlice';
import { useCan } from '../components/Can';
import RoomDetail from '../components/RoomDetail';
import {
  Card, ConfirmationDialog, DataTable, Drawer, FilterDropdown, PageHeader, StatusBadge,
} from '../components/ui';
import { fmtDate } from '../utils/helpers';

export function RoomDetailPage() {
  const { id } = useParams();
  return (
    <>
      <PageHeader title="Room details" />
      <Card><RoomDetail id={id} /></Card>
    </>
  );
}

const seatsOf = (r) => r.seats || [];
const filled = (r) => seatsOf(r).filter((s) => s.userId || s.isRobot);

function PlayerDots({ room }) {
  const seats = seatsOf(room);
  const n = filled(room).length;
  return (
    <span title={`${n} of 4 seats taken`}>
      <span className="dots" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => {
          const s = seats.find((x) => x.seat === i) || seats[i];
          const on = s && (s.userId || s.isRobot);
          return <i key={i} className={on ? (s.isRobot ? 'bot' : 'on') : ''} />;
        })}
      </span>
      {' '}{n}/4
    </span>
  );
}

export default function Rooms() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, meta, status, error, saving } = useSelector((s) => s.rooms);
  const canManage = useCan('rooms.manage');
  const [q, setQ] = useState({ status: '', isPrivate: '', page: 1, limit: 10 });
  const [drawerId, setDrawerId] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const load = () => dispatch(fetchRooms(Object.fromEntries(Object.entries(q).filter(([, v]) => v !== ''))));
  useEffect(() => {
    load();
  }, [q, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch) => setQ((p) => ({ ...p, page: 1, ...patch }));
  const hostName = (r) => {
    const h = seatsOf(r).find((s) => s.userId && s.userId === r.hostId);
    return h ? h.username : r.hostId ? String(r.hostId).slice(0, 8) : '-';
  };
  const columns = [
    { key: 'code', label: 'Code', render: (r) => <code>{r.code}</code> },
    { key: 'name', label: 'Name' },
    { key: 'host', label: 'Creator / host', render: hostName },
    { key: 'players', label: 'Players', render: (r) => <PlayerDots room={r} /> },
    { key: 'robots', label: 'Robots', render: (r) => seatsOf(r).filter((s) => s.isRobot).length },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge value={r.status} /> },
    { key: 'isPrivate', label: 'Type', render: (r) => <StatusBadge value={r.isPrivate ? 'Private' : 'Public'} tone={r.isPrivate ? 'primary' : 'info'} /> },
    { key: 'waitingDeadline', label: 'Waiting until', render: (r) => fmtDate(r.waitingDeadline) },
  ];

  const open = (r) => !['COMPLETED', 'CANCELLED'].includes(r.status);
  const rowActions = (r) => [
    { label: 'View details', icon: faEye, onClick: () => setDrawerId(r.id) },
    { label: 'Cancel room', icon: faBan, hidden: !canManage || !open(r) || r.status === 'PLAYING', onClick: () => setConfirm({ room: r, action: 'cancel', body: {} }) },
    { label: 'Force close', icon: faPowerOff, danger: true, hidden: !canManage || !open(r), onClick: () => setConfirm({ room: r, action: 'close', body: { force: true } }) },
  ];

  const run = async (reason) => {
    const { room, action, body } = confirm;
    const r = await dispatch(roomAction({ id: room.id, action, body: { ...body, reason } }));
    setConfirm(null);
    if (roomAction.fulfilled.match(r)) {
      toast.success(action === 'cancel' ? 'Room cancelled' : 'Room closed');
      load();
    }
  };

  return (
    <>
      <PageHeader title="Rooms" subtitle="Monitor and moderate game rooms" />
      <Card>
        <div className="toolbar">
          <FilterDropdown label="Status filter" value={q.status} onChange={(v) => set({ status: v })} allLabel="All statuses"
            options={['WAITING', 'STARTING', 'PLAYING', 'COMPLETED', 'CANCELLED']} />
          <FilterDropdown label="Visibility filter" value={q.isPrivate} onChange={(v) => set({ isPrivate: v })} allLabel="Public & private"
            options={[{ value: 'false', label: 'Public' }, { value: 'true', label: 'Private' }]} />
        </div>
        <DataTable columns={columns} rows={items} loading={status === 'loading'} error={status === 'failed' ? error : null} onRetry={load}
          onRowClick={(r) => setDrawerId(r.id)} rowActions={rowActions} meta={meta} onPage={(page) => setQ((p) => ({ ...p, page }))} empty="No rooms found" />
      </Card>
      <Drawer open={Boolean(drawerId)} title="Room" wide onClose={() => { setDrawerId(null); dispatch(clearSelectedRoom()); }}>
        {drawerId && (
          <>
            <button type="button" className="btn btn-link" onClick={() => navigate(`/rooms/${drawerId}`)}>Open full page</button>
            <RoomDetail id={drawerId} />
          </>
        )}
      </Drawer>
      <ConfirmationDialog open={Boolean(confirm)} danger withReason busy={saving}
        title={confirm?.action === 'cancel' ? 'Cancel room' : 'Force close room'} confirmLabel={confirm?.action === 'cancel' ? 'Cancel room' : 'Force close'}
        message={confirm?.action === 'cancel'
          ? `Cancel room ${confirm?.room?.code} before the game starts?`
          : `Force-close room ${confirm?.room?.code} and any game in it. This is audited and cannot be undone.`}
        onConfirm={run} onCancel={() => setConfirm(null)} />
    </>
  );
}
