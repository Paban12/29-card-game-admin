/**
 * Field rules. A rule is (value, allValues) => error message | '' . Rules mirror the server (common/validate.js and the controllers).
 */
const str = (v) => (v === undefined || v === null ? '' : String(v));
const empty = (v) => str(v).trim() === '';

export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const USERNAME_RE = /^[A-Za-z0-9_.-]+$/;
export const MOBILE_RE = /^\+?[0-9]{8,15}$/;

export const required = (msg = 'This field is required') => (v) => (empty(v) ? msg : '');
export const minLen = (n) => (v) => (!empty(v) && str(v).trim().length < n ? `Use at least ${n} characters` : '');
export const maxLen = (n) => (v) => (str(v).trim().length > n ? `Use at most ${n} characters` : '');
export const pattern = (re, msg) => (v) => (!empty(v) && !re.test(str(v).trim()) ? msg : '');
export const email = () => pattern(EMAIL_RE, 'Enter a valid email like name@example.com');
export const username = () => pattern(USERNAME_RE, 'Use letters, digits, _ . - only');
export const mobile = () => pattern(MOBILE_RE, 'Enter 8 to 15 digits, optionally starting with +');
export const password = () => (v) => {
  if (empty(v)) return '';
  const s = str(v);
  if (s.length < 8) return 'Use at least 8 characters';
  if (s.length > 100) return 'Use at most 100 characters';
  return /[A-Za-z]/.test(s) && /\d/.test(s) ? '' : 'Include at least one letter and one number';
};

export const integer = (msg = 'Enter a whole number') => (v) => (!empty(v) && !Number.isInteger(Number(v)) ? msg : '');
export const number = (msg = 'Enter a number') => (v) => (!empty(v) && Number.isNaN(Number(v)) ? msg : '');
export const min = (n, msg) => (v) => (!empty(v) && Number(v) < n ? msg || `Must be at least ${n}` : '');
export const max = (n, msg) => (v) => (!empty(v) && Number(v) > n ? msg || `Must be at most ${n}` : '');
export const notZero = (msg = 'Must not be zero') => (v) => (!empty(v) && Number(v) === 0 ? msg : '');
export const oneOf = (list, msg = 'Pick a valid option') => (v) => (!empty(v) && !list.includes(v) ? msg : '');

/** Date (YYYY-MM-DD or datetime) must be valid. */
export const validDate = (msg = 'Enter a valid date') => (v) => (!empty(v) && Number.isNaN(new Date(v).getTime()) ? msg : '');
/** This date must be on/after another field's date (e.g. end >= start). */
export const notBefore = (otherName, label = 'the start date') => (v, all) => {
  if (empty(v) || empty(all?.[otherName])) return '';
  return new Date(v) < new Date(all[otherName]) ? `Must be on or after ${label}` : '';
};

/** First failing rule's message, or ''. */
export const validateValue = (rules = [], value, all = {}) => {
  for (const r of rules) {
    const m = r(value, all);
    if (m) return m;
  }
  return '';
};

export const validateAll = (schema, values) => {
  const errors = {};
  for (const [name, rules] of Object.entries(schema)) {
    const m = validateValue(rules, values[name], values);
    if (m) errors[name] = m;
  }
  return errors;
};

/** Normalise server errors ([{field,message}] or {field: message}) to {field: message}. */
export const serverErrorMap = (errors) => {
  if (!errors) return {};
  if (Array.isArray(errors)) return Object.fromEntries(errors.filter((e) => e && e.field).map((e) => [e.field, e.message || 'Invalid value']));
  return typeof errors === 'object' ? errors : {};
};
