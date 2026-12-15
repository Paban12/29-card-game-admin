import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'react-toastify';
import useFormValidation from '../hooks/useFormValidation';
import { NumberField, PasswordField, TextField } from '../components/form/Fields';
import {
  email, integer, max, min, minLen, notBefore, notZero, password, required, serverErrorMap, username, validateAll, validDate, mobile,
} from '../utils/validators';
import { toCsv } from '../utils/csv';

describe('validators', () => {
  it('checks email, username, mobile and password like the server', () => {
    expect(email()('a@b.co')).toBe('');
    expect(email()('nope')).toMatch(/valid email/i);
    expect(username()('bad name!')).toMatch(/letters, digits/i);
    expect(mobile()('+919876543210')).toBe('');
    expect(mobile()('12')).toMatch(/8 to 15/);
    expect(password()('abc')).toMatch(/at least 8/);
    expect(password()('abcdefgh')).toMatch(/letter and one number/);
    expect(password()('abcdefg1')).toBe('');
  });
  it('checks numbers and ranges', () => {
    expect(integer()('1.5')).toMatch(/whole/);
    expect(min(0)('-1')).toMatch(/at least 0/);
    expect(max(10)('11')).toMatch(/at most 10/);
    expect(notZero()('0')).toMatch(/zero/);
    expect(required()('   ')).toBeTruthy();
    expect(minLen(3)('ab')).toMatch(/at least 3/);
  });
  it('requires the end date to be on or after the start date', () => {
    const schema = { from: [validDate()], to: [validDate(), notBefore('from')] };
    expect(validateAll(schema, { from: '2026-02-01', to: '2026-01-01' }).to).toMatch(/on or after/);
    expect(validateAll(schema, { from: '2026-01-01', to: '2026-01-01' })).toEqual({});
    expect(validateAll(schema, { from: 'x', to: '' }).from).toMatch(/valid date/);
  });
  it('maps server errors from an array or an object', () => {
    expect(serverErrorMap([{ field: 'email', message: 'Taken' }])).toEqual({ email: 'Taken' });
    expect(serverErrorMap({ a: 'b' })).toEqual({ a: 'b' });
    expect(serverErrorMap(undefined)).toEqual({});
  });
});

describe('csv', () => {
  it('quotes commas and neutralises spreadsheet formulas', () => {
    const csv = toCsv([{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }], [{ a: 'x,y', b: '=SUM(1)' }, { a: 'say "hi"', b: 5 }]);
    expect(csv.split('\r\n')).toEqual(['A,B', '"x,y",\'=SUM(1)', '"say ""hi""",5']);
  });
});

const SCHEMA = {
  name: [required('Name is required'), minLen(2)],
  amount: [required('Enter an amount'), integer(), min(1, 'Must be at least 1')],
  pw: [password()],
};

function Demo({ onSubmit }) {
  const form = useFormValidation({ initial: { name: '', amount: '', pw: '' }, schema: SCHEMA, onSubmit, successMessage: 'Saved!' });
  return (
    <form onSubmit={form.handleSubmit} noValidate>
      <TextField label="Name" f={form.field('name')} />
      <NumberField label="Amount" f={form.field('amount')} />
      <PasswordField label="Secret" f={form.field('pw')} />
      <button>Go</button>
      <output data-testid="values">{JSON.stringify(form.values)}</output>
    </form>
  );
}

describe('useFormValidation', () => {
  it('validates on blur, then on change, with an icon error under the field', async () => {
    render(<Demo onSubmit={vi.fn()} />);
    const name = screen.getByLabelText('Name');
    await userEvent.click(name);
    await userEvent.tab();
    expect(await screen.findByRole('alert')).toHaveTextContent('Name is required');
    await userEvent.type(name, 'A');
    expect(screen.getByText(/at least 2/)).toBeInTheDocument();
    await userEvent.type(name, 'b');
    await waitFor(() => expect(screen.queryByText(/at least 2/)).not.toBeInTheDocument());
  });

  it('does not show errors while typing in an untouched field', async () => {
    render(<Demo onSubmit={vi.fn()} />);
    await userEvent.type(screen.getByLabelText('Name'), 'A');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('trims on blur and submits trimmed values', async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<Demo onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Name'), '  Ann  ');
    await userEvent.type(screen.getByLabelText('Amount'), '5');
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ name: 'Ann', amount: '5', pw: '' }));
    expect(toast.success).toHaveBeenCalledWith('Saved!');
  });

  it('focuses and shakes the first bad field on a bad submit and does not call the server', async () => {
    const onSubmit = vi.fn();
    const { container } = render(<Demo onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Name')).toHaveFocus();
    expect(container.querySelector('.ff.shake')).not.toBeNull();
    expect(screen.getAllByRole('alert').length).toBe(2);
  });

  it('maps server field errors to the field and shows one friendly toast', async () => {
    toast.error.mockClear();
    const err = Object.assign(new Error('Validation failed'), { errors: [{ field: 'name', message: 'Name already used' }] });
    render(<Demo onSubmit={vi.fn().mockRejectedValue(err)} />);
    await userEvent.type(screen.getByLabelText('Name'), 'Ann');
    await userEvent.type(screen.getByLabelText('Amount'), '5');
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Name already used');
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error.mock.calls[0][0]).toMatch(/highlighted fields/i);
  });

  it('toggles password visibility', async () => {
    render(<Demo onSubmit={vi.fn()} />);
    const input = screen.getByLabelText('Secret');
    expect(input).toHaveAttribute('type', 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');
  });
});
