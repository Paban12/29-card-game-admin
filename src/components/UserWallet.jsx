import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { adjustUserWallet, fetchUserWallet } from '../features/rewards/rewardsAdminSlice';
import Can from './Can';
import { Card, LoadingSkeleton, MiniTable } from './ui';
import { fmtNum } from '../utils/helpers';

/** Wallet tab of the user detail: balance, ledger and the permission-gated "Adjust coins" form. */
export default function UserWallet({ id }) {
  const dispatch = useDispatch();
  const { wallet, walletStatus, adjusting } = useSelector((s) => s.rewards);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { dispatch(fetchUserWallet(id)); }, [id, dispatch]);

  const submit = async (e) => {
    e.preventDefault();
    const n = Number(amount);
    if (!Number.isInteger(n) || n === 0) return setError('Enter a non-zero whole number (negative removes coins)');
    if (reason.trim().length < 3) return setError('A reason of at least 3 characters is required');
    setError('');
    const r = await dispatch(adjustUserWallet({ id, amount: n, reason: reason.trim() }));
    if (adjustUserWallet.fulfilled.match(r)) {
      toast.success(`Balance is now ${r.payload.balance}`);
      setAmount('');
      setReason('');
    }
    return undefined;
  };

  if (walletStatus === 'loading' && !wallet) return <LoadingSkeleton lines={4} />;
  if (!wallet) return <p className="muted">Wallet unavailable</p>;
  const rows = (wallet.transactions || []).map((t) => ({ when: t.createdAt, type: t.type, amount: t.amount, balanceAfter: t.balanceAfter, note: t.note || '' }));
  return (
    <div data-testid="user-wallet">
      <div className="wallet-summary">
        <div><small>Balance</small><h3 data-testid="wallet-balance" style={{ margin: 0 }}>{fmtNum(wallet.balance)} coins</h3></div>
        <div><small>Earned</small><div>{fmtNum(wallet.totalEarned)}</div></div>
        <div><small>Spent</small><div>{fmtNum(wallet.totalSpent)}</div></div>
        <div><small>Level</small><div>{wallet.level?.level ?? '-'}</div></div>
      </div>
      <Can permission="users.edit">
        <form className="form" onSubmit={submit} aria-label="Adjust coins">
          <h4>Adjust coins</h4>
          <label>Amount<input type="number" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 250 or -100" /></label>
          <label>Reason<input value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="Shown in the audit log" /></label>
          {error && <div role="alert" className="error">{error}</div>}
          <button className="btn btn-primary" disabled={adjusting}>{adjusting ? 'Saving...' : 'Adjust coins'}</button>
        </form>
      </Can>
      <Card title="Transactions"><MiniTable rows={rows} empty="No transactions" /></Card>
    </div>
  );
}
