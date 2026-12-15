import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faScrewdriverWrench } from '@fortawesome/free-solid-svg-icons';
import { saveSettings } from '../features/settings/settingsSlice';
import useFormValidation from '../hooks/useFormValidation';
import { TextAreaField, TextField } from './form/Fields';
import { Badge, Card, ConfirmationDialog, Toggle } from './ui';
import { useCan } from './Can';
import { maxLen } from '../utils/validators';

const NAME_RE = /^[A-Za-z0-9_.-]{3,30}$/;
const parseList = (s) => String(s || '').split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const SCHEMA = {
  message: [maxLen(300)],
  endsAt: [
    (v) => (v && Number.isNaN(new Date(v).getTime()) ? 'Enter a valid date and time' : ''),
    (v, all) => (all.enabled && v && new Date(v).getTime() <= Date.now() ? 'End time must be in the future' : ''),
  ],
  allowList: [
    (v) => {
      const list = parseList(v);
      if (list.length > 20) return 'Allow at most 20 usernames';
      const bad = list.find((n) => !NAME_RE.test(n));
      return bad ? `"${bad}" is not a valid username (3-30 letters, digits, _ . -)` : '';
    },
  ],
};

/** Maintenance mode controls. Enforced by the backend (503 MAINTENANCE for players); admins are always let through. */
export default function MaintenanceCard() {
  const dispatch = useDispatch();
  const canEdit = useCan('settings.edit');
  const general = useSelector((s) => s.settings.values['general.settings']) || {};
  const [confirm, setConfirm] = useState(null);
  const form = useFormValidation({
    initial: { enabled: false, message: '', endsAt: '', allowList: '' },
    schema: SCHEMA,
    serverFieldMap: { maintenanceMessage: 'message', maintenanceEndsAt: 'endsAt', maintenanceAllowList: 'allowList' },
    onSubmit: (v) => setConfirm(v),
  });
  const { reset } = form;
  useEffect(() => {
    reset({
      enabled: Boolean(general.maintenanceMode), message: general.maintenanceMessage || '',
      endsAt: toLocalInput(general.maintenanceEndsAt), allowList: (general.maintenanceAllowList || []).join(', '),
    });
  }, [general.maintenanceMode, general.maintenanceMessage, general.maintenanceEndsAt, general.maintenanceAllowList]); // eslint-disable-line react-hooks/exhaustive-deps

  const apply = async () => {
    const v = confirm;
    const r = await dispatch(saveSettings({
      'general.settings': {
        maintenanceMode: v.enabled, maintenanceMessage: v.message, maintenanceEndsAt: v.endsAt ? new Date(v.endsAt).toISOString() : null,
        maintenanceAllowList: parseList(v.allowList),
      },
    }));
    setConfirm(null);
    if (saveSettings.fulfilled.match(r)) toast.success(v.enabled ? 'Maintenance mode is ON' : 'Maintenance mode is OFF');
  };

  const on = Boolean(general.maintenanceMode);
  const turningOn = confirm?.enabled && !on;
  return (
    <Card title="Maintenance mode">
      <p className="muted" role="status">
        <FontAwesomeIcon icon={faScrewdriverWrench} /> Status: <Badge tone={on ? 'danger' : 'success'} value={on ? 'ON' : 'OFF'} />
        {' '}While on, players see a maintenance screen and cannot sign in, create or join rooms. Matches already running can finish. Admins and the allowed usernames below are never blocked.
      </p>
      <div className="form" aria-label="Maintenance form">
        <Toggle label="Maintenance mode" checked={form.values.enabled} disabled={!canEdit} onChange={(v) => form.setValue('enabled', v)} />
        <TextAreaField label="Message shown to players" f={form.field('message')} rows={2} maxLength={300} disabled={!canEdit}
          placeholder="We are making the game better. Back soon!" hint={`${form.values.message.length}/300`} />
        <TextField label="Ends at (optional)" f={form.field('endsAt')} type="datetime-local" disabled={!canEdit} hint="Maintenance switches off by itself at this time and players see a countdown." />
        <TextField label="Allowed usernames (optional)" f={form.field('allowList')} disabled={!canEdit} placeholder="testplayer, qa_anna" hint="These players can still sign in and play, e.g. testers." />
        {canEdit && <button type="button" className="btn btn-primary" disabled={form.submitting} onClick={form.handleSubmit}>Apply maintenance settings</button>}
      </div>
      <ConfirmationDialog open={Boolean(confirm)} danger={Boolean(turningOn)} title={turningOn ? 'Turn maintenance mode ON?' : 'Save maintenance settings?'}
        confirmLabel={turningOn ? 'Turn ON' : 'Save'} onCancel={() => setConfirm(null)} onConfirm={apply}
        message={turningOn ? 'Players will be blocked right away and connected players are told. Matches in progress can finish. This is recorded in the audit log.' : 'The maintenance settings will be saved and recorded in the audit log.'} />
    </Card>
  );
}
