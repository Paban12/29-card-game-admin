import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import useFormValidation from '../hooks/useFormValidation';
import { NumberField, TextField } from './form/Fields';
import { integer, max, maxLen, min, minLen, notZero, required } from '../utils/validators';
import { adjustUserWallet, fetchUserWallet } from '../features/rewards/rewardsAdminSlice';
import Can from './Can';
import { Card, LoadingSkeleton, MiniTable } from './ui';
import { fmtNum } from '../utils/helpers';

const LIMIT = 1000000;
const ADJUST_SCHEMA = {
  amount: [required('Enter an amount'), integer('Use a whole number of coins'), notZero('Amount cannot be zero'), min(-LIMIT, 'At most 1,000,000 coins can be removed at once'), max(LIMIT, 'At most 1,000,000 coins can be added at once')],
  reason: [required('A reason is required'), minLen(3), maxLen(200)],
};

/** Wallet tab of the user detail: balance, ledger and the permission-gated "Adjust coins" form. */
export default function UserWallet({ id }) {
  const dispatch = useDispatch();
  const { wallet, walletStatus, adjusting } = useSelector((s) => s.rewards);

  useEffect(() => { dispatch(fetchUserWallet(id)); }, [id, dispatch]);

  const form = useFormValidation({
    initial: { amount: '', reason: '' }, schema: ADJUST_SCHEMA, successMessage: 'Coins adjusted',
    onSubmit: (v) => dispatch(adjustUserWallet({ id, amount: Number(v.amount), reason: v.reason })),
  });
  const { reset } = form;
  const lastBalance = wallet?.balance;
  const submit = async (e) => {
    const res = await form.handleSubmit(e);
    if (res.ok) reset();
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
      <Can permission="wallet.adjust">
        <form className="form" onSubmit={submit} noValidate aria-label="Adjust coins">
          <h4>Adjust coins</h4>
          <NumberField label="Amount" f={form.field('amount')} step="1" placeholder="e.g. 250 or -100" hint={`Negative removes coins. Balance now .`} />
          <TextField label="Reason" f={form.field('reason')} maxLength={200} placeholder="Shown in the audit log" />
          <button className="btn btn-primary" disabled={adjusting || form.submitting}>{adjusting ? 'Saving...' : 'Adjust coins'}</button>
        </form>
      </Can>
      <Card title="Transactions"><MiniTable rows={rows} empty="No transactions" /></Card>
    </div>
  );
}
