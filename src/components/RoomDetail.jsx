import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { fetchRoomById, roomAction } from '../features/rooms/roomsSlice';
import Can from './Can';
import { Badge, ConfirmationDialog, KeyValues, LoadingSkeleton, MiniTable } from './ui';

export default function RoomDetail({ id }) {
  const dispatch = useDispatch();
  const { selected: room, selectedStatus, saving } = useSelector((s) => s.rooms);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    dispatch(fetchRoomById(id));
  }, [id, dispatch]);

  if (selectedStatus === 'loading' && !room) return <LoadingSkeleton lines={6} />;
  if (!room) return <p className="muted">Room not found</p>;

  const seats = room.seats || room.players || [];
  const closed = ['COMPLETED', 'CANCELLED'].includes(room.status);

  const run = async (reason) => {
    const { action, body } = confirm;
    const r = await dispatch(roomAction({ id, action, body: { ...body, reason } }));
    setConfirm(null);
    if (roomAction.fulfilled.match(r)) {
      toast.success('Done');
      dispatch(fetchRoomById(id));
    }
  };

  return (
    <div>
      <div className="user-head"><h2>{room.name}</h2><Badge value={room.status} /></div>
      <KeyValues data={room} keys={['id', 'code', 'isPrivate', 'mode', 'robotsAllowed', 'hostId', 'waitingDeadline', 'createdAt']} />
      {room.gameId && <p><Link to={`/games/${room.gameId}`}>Open live game</Link></p>}
      <h4>Players (4 seats)</h4>
      <div className="table-wrap">
        <table className="table compact stack">
          <thead><tr><th>Seat</th><th>Team</th><th>Player</th><th>Type</th><th>Ready</th><th>Connected</th><th /></tr></thead>
          <tbody>
            {[0, 1, 2, 3].map((n) => {
              const p = seats.find((x) => x.seat === n);
              return (
                <tr key={n}>
                  <td data-label="Seat">{n}</td><td data-label="Team">{p?.team || (n % 2 === 0 ? 'A' : 'B')}</td>
                  <td data-label="Player">{p ? p.username || p.userId : <span className="muted">empty</span>}</td>
                  <td data-label="Type">{p ? (p.isRobot ? `Robot (${p.robotDifficulty || '-'})` : 'Human') : '-'}</td>
                  <td data-label="Ready">{p ? String(Boolean(p.ready)) : '-'}</td>
                  <td data-label="Connected">{p ? <Badge value={p.connected ? 'ONLINE' : 'OFFLINE'} /> : '-'}</td>
                  <td>
                    {p && !p.isRobot && p.userId && !closed && (
                      <Can permission="rooms.manage">
                        <button className="btn btn-sm btn-danger-outline"
                          onClick={() => setConfirm({ action: 'remove-player', body: { userId: p.userId }, title: 'Remove player', label: 'Remove', msg: `Remove ${p.username} from this room?` })}>
                          Remove
                        </button>
                      </Can>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!closed && (
        <Can permission="rooms.manage">
          <div className="btn-row">
            <button className="btn btn-outline" onClick={() => setConfirm({ action: 'cancel', body: {}, title: 'Cancel room', label: 'Cancel room', msg: 'Cancel this room before the game starts?' })}>
              Cancel room
            </button>
            <button className="btn btn-danger" onClick={() => setConfirm({ action: 'close', body: { force: true }, title: 'Force close room', label: 'Force close', msg: 'Force-close this room and any game in it. This is audited and cannot be undone.' })}>
              Force close
            </button>
          </div>
        </Can>
      )}
      <h4>Room history</h4>
      <MiniTable rows={room.history || []} empty="No history" />
      <ConfirmationDialog open={Boolean(confirm)} danger withReason busy={saving} title={confirm?.title} confirmLabel={confirm?.label}
        message={confirm?.msg} onConfirm={run} onCancel={() => setConfirm(null)} />
    </div>
  );
}
