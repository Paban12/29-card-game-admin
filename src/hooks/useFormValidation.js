import { useCallback, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { serverErrorMap, validateAll, validateValue } from '../utils/validators';

/**
 * Shared form state + validation.
 *  - validates a field on blur, then on every change once it has been touched
 *  - trims string values on blur and on submit
 *  - on a bad submit: marks everything touched, focuses and shakes the first bad field
 *  - maps server errors ({ errors: [{field,message}] }) to their fields
 *  - shows one friendly toast for the result
 *
 * onSubmit(values) may throw, or return an RTK thunk action (rejected actions carry payload + meta.fieldErrors).
 */
export default function useFormValidation({
  initial = {}, schema = {}, onSubmit, successMessage, errorMessage = 'Please fix the highlighted fields', serverFieldMap = {},
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [shake, setShake] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const refs = useRef({});
  const valuesRef = useRef(values);
  valuesRef.current = values;

  const put = (next) => { valuesRef.current = next; setValues(next); };

  const check = useCallback((name, all) => {
    const m = validateValue(schema[name], all[name], all);
    setErrors((e) => {
      const n = { ...e };
      if (m) n[name] = m; else delete n[name];
      return n;
    });
    return m;
  }, [schema]);

  const setValue = (name, value) => {
    const next = { ...valuesRef.current, [name]: value };
    put(next);
    if (touched[name]) check(name, next);
    // dependent fields (e.g. end date after start date) re-check once touched
    Object.keys(schema).forEach((k) => { if (k !== name && touched[k]) check(k, next); });
  };

  const blur = (name) => {
    setTouched((t) => ({ ...t, [name]: true }));
    let v = valuesRef.current[name];
    if (typeof v === 'string' && v !== v.trim()) {
      v = v.trim();
      put({ ...valuesRef.current, [name]: v });
    }
    check(name, { ...valuesRef.current, [name]: v });
  };

  const field = (name) => ({
    name,
    value: values[name] ?? '',
    error: errors[name] || '',
    shake: shake === name,
    onChange: (e) => setValue(name, e && e.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e),
    onBlur: () => blur(name),
    inputRef: (el) => { refs.current[name] = el; },
  });

  const focusFirst = (errs) => {
    const first = Object.keys(schema).find((k) => errs[k]) || Object.keys(errs)[0];
    if (!first) return;
    setShake(first);
    const el = refs.current[first];
    if (el && el.focus) el.focus();
    setTimeout(() => setShake((s) => (s === first ? null : s)), 600);
  };

  const trimmed = () => Object.fromEntries(Object.entries(valuesRef.current).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));

  function failWith(fe) {
    const mapped = Object.fromEntries(Object.entries(fe).map(([k, m]) => [serverFieldMap[k] || k, m]));
    setErrors((cur) => ({ ...cur, ...mapped }));
    focusFirst(mapped);
    toast.error(errorMessage, { toastId: 'form-fix-fields' });
    return { ok: false, fieldErrors: mapped };
  }

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const clean = trimmed();
    put({ ...valuesRef.current, ...clean });
    const errs = validateAll(schema, clean);
    setTouched(Object.fromEntries(Object.keys(schema).map((k) => [k, true])));
    setErrors(errs);
    if (Object.keys(errs).length) {
      focusFirst(errs);
      return { ok: false };
    }
    setSubmitting(true);
    try {
      const res = await onSubmit(clean);
      if (res && res.meta && res.meta.requestStatus === 'rejected') {
        const fe = serverErrorMap(res.meta.fieldErrors);
        if (Object.keys(fe).length) return failWith(fe);
        return { ok: false, message: res.payload }; // the API layer already showed its toast
      }
      if (res && res.error) return { ok: false };
      if (successMessage) toast.success(successMessage);
      return { ok: true, result: res };
    } catch (err) {
      const fe = serverErrorMap(err && err.errors);
      if (Object.keys(fe).length) return failWith(fe);
      toast.error((err && err.message) || 'Something went wrong. Please try again.');
      return { ok: false, message: err && err.message };
    } finally {
      setSubmitting(false);
    }
  };

  const reset = (next = initial) => { put(next); setErrors({}); setTouched({}); };

  return { values, errors, touched, submitting, field, setValue, handleSubmit, reset, hasErrors: Object.keys(errors).length > 0 };
}
