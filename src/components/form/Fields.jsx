import { useId, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleExclamation, faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';

/** Label + control + error text (with icon) underneath. `f` is the object returned by useFormValidation().field(name). */
export function FormField({ label, id, error, hint, shake, className = '', children }) {
  return (
    <div className={`ff ${error ? 'has-error' : ''} ${shake ? 'shake' : ''} ${className}`}>
      {label && <label htmlFor={id}>{label}</label>}
      {children}
      {error ? (
        <span id={`${id}-err`} className="field-error" role="alert"><FontAwesomeIcon icon={faCircleExclamation} /> {error}</span>
      ) : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

const inputProps = (f, id) => ({
  id, name: f.name, value: f.value, onChange: f.onChange, onBlur: f.onBlur, ref: f.inputRef,
  'aria-invalid': f.error ? true : undefined, 'aria-describedby': f.error ? `${id}-err` : undefined,
});

export function TextField({ label, f, hint, className, ...rest }) {
  const id = useId();
  return (
    <FormField label={label} id={id} error={f.error} hint={hint} shake={f.shake} className={className}>
      <input {...inputProps(f, id)} {...rest} />
    </FormField>
  );
}

export function NumberField({ label, f, hint, className, ...rest }) {
  return <TextField label={label} f={f} hint={hint} className={className} type="number" inputMode="numeric" {...rest} />;
}

export function DateField({ label, f, hint, className, ...rest }) {
  return <TextField label={label} f={f} hint={hint} className={className} type="date" {...rest} />;
}

export function TextAreaField({ label, f, hint, className, ...rest }) {
  const id = useId();
  return (
    <FormField label={label} id={id} error={f.error} hint={hint} shake={f.shake} className={className}>
      <textarea {...inputProps(f, id)} {...rest} />
    </FormField>
  );
}

export function SelectField({ label, f, options = [], allLabel, className, ...rest }) {
  const id = useId();
  return (
    <FormField label={label} id={id} error={f.error} shake={f.shake} className={className}>
      <select {...inputProps(f, id)} {...rest}>
        {allLabel !== undefined && <option value="">{allLabel}</option>}
        {options.map((o) => {
          const opt = typeof o === 'object' ? o : { value: o, label: o };
          return <option key={opt.value} value={opt.value}>{opt.label}</option>;
        })}
      </select>
    </FormField>
  );
}

export function PasswordField({ label = 'Password', f, hint, className, ...rest }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <FormField label={label} id={id} error={f.error} hint={hint} shake={f.shake} className={className}>
      <div className="input-affix">
        <input {...inputProps(f, id)} type={shown ? 'text' : 'password'} {...rest} />
        <button type="button" className="icon-btn" aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown} onClick={() => setShown((s) => !s)}>
          <FontAwesomeIcon icon={shown ? faEyeSlash : faEye} />
        </button>
      </div>
    </FormField>
  );
}
