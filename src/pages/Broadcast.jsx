import { useState } from 'react';
import { toast } from 'react-toastify';
import { historyApi } from '../api/historyApi';
import useFormValidation from '../hooks/useFormValidation';
import { TextAreaField, TextField } from '../components/form/Fields';
import { Card, ConfirmationDialog, PageHeader } from '../components/ui';
import { maxLen, minLen, required } from '../utils/validators';

const SCHEMA = { title: [required('Give the announcement a title'), minLen(2), maxLen(120)], body: [maxLen(500)] };

/** Broadcast composer: sends an in-app notification to every active player. */
export default function Broadcast() {
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(null);
  const form = useFormValidation({ initial: { title: '', body: '' }, schema: SCHEMA, onSubmit: async (v) => { setPending(v); } });
  const { reset } = form;

  const send = async () => {
    setBusy(true);
    try {
      const r = await historyApi.broadcast(pending);
      setLast(r.data);
      toast.success(`Announcement sent to ${r.data.recipients} player${r.data.recipients === 1 ? '' : 's'}`);
      setPending(null);
      reset();
    } catch (e) {
      const fe = Array.isArray(e.errors) ? e.errors : [];
      if (fe.length) { setPending(null); toast.error('Please fix the highlighted fields'); } // server rules mirror the client ones
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Broadcast" subtitle="Send an announcement to all active players. It appears in their notifications." />
      <Card className="reveal">
        <form className="form" onSubmit={form.handleSubmit} noValidate aria-label="Broadcast form">
          <TextField label="Title" f={form.field('title')} maxLength={120} placeholder="e.g. Maintenance tonight at 10 pm" />
          <TextAreaField label="Message (optional)" f={form.field('body')} maxLength={500} rows={4} hint={`${form.values.body.length}/500`} />
          <button className="btn btn-primary" disabled={form.submitting}>Review and send</button>
        </form>
        {last && <p className="muted" role="status">Last broadcast reached {last.recipients} player{last.recipients === 1 ? '' : 's'}{last.capped ? ' (limit reached; the rest were not notified)' : ''}.</p>}
      </Card>
      <ConfirmationDialog open={Boolean(pending)} title="Send announcement?" confirmLabel="Send to all players" busy={busy}
        message={pending ? `"${pending.title}" will be sent to every active player. This cannot be undone and is recorded in the audit log.` : ''}
        onConfirm={send} onCancel={() => setPending(null)} />
    </>
  );
}
