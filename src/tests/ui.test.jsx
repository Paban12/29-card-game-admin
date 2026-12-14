import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { faUsers } from '@fortawesome/free-solid-svg-icons';
import {
  ChartCard, ConfirmationDialog, DataTable, StatCard, trendPercent,
} from '../components/ui';

describe('StatCard', () => {
  it('renders the real value and no trend unless one is given', () => {
    render(<StatCard label="Total Users" value="120" icon={faUsers} />);
    expect(screen.getByTestId('stat-Total Users')).toHaveTextContent('120');
    expect(screen.queryByTestId('trend-Total Users')).toBeNull();
  });
  it('ignores non-numeric trends and shows a real one', () => {
    const { rerender } = render(<StatCard label="Games Today" value="4" trend={null} />);
    expect(screen.queryByTestId('trend-Games Today')).toBeNull();
    rerender(<StatCard label="Games Today" value="4" trend={undefined} />);
    expect(screen.queryByTestId('trend-Games Today')).toBeNull();
    rerender(<StatCard label="Games Today" value="4" trend={25} />);
    expect(screen.getByTestId('trend-Games Today')).toHaveTextContent('+25%');
  });
  it('only computes a trend when a comparable previous value exists', () => {
    expect(trendPercent(5, 0)).toBeNull();
    expect(trendPercent(5, null)).toBeNull();
    expect(trendPercent(6, 4)).toBe(50);
    expect(trendPercent(2, 4)).toBe(-50);
  });
});

describe('ChartCard', () => {
  const data = [{ date: '12-01', games: 1 }, { date: '12-02', games: 2 }];
  it('offers 7/14/30/90 day ranges and reports the choice', async () => {
    const onRangeChange = vi.fn();
    render(<ChartCard title="Games" data={data} range={14} onRangeChange={onRangeChange} />);
    expect(screen.getByRole('button', { name: 'Last 14 days' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Last 30 days' }));
    expect(onRangeChange).toHaveBeenCalledWith(30);
    for (const n of [7, 90]) expect(screen.getByRole('button', { name: `Last ${n} days` })).toBeInTheDocument();
  });
  it('shows an empty state instead of inventing data', () => {
    render(<ChartCard title="Games" data={[]} />);
    expect(screen.getByText('No data')).toBeInTheDocument();
  });
  it('shows a skeleton while loading', () => {
    render(<ChartCard title="Games" data={data} loading />);
    expect(screen.getByTitle ? document.querySelector('.skeleton') : null).not.toBeNull();
  });
});

describe('DataTable', () => {
  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'score', label: 'Score' },
  ];
  const rows = [{ id: '1', name: 'Ann', score: 3 }, { id: '2', name: 'Bo', score: 5 }];

  it('toggles sort direction on header click', async () => {
    const onSort = vi.fn();
    const { rerender } = render(<DataTable columns={columns} rows={rows} sort="" onSort={onSort} />);
    await userEvent.click(screen.getByRole('columnheader', { name: /Name/ }));
    expect(onSort).toHaveBeenLastCalledWith('name');
    rerender(<DataTable columns={columns} rows={rows} sort="name" onSort={onSort} />);
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(screen.getByRole('columnheader', { name: /Name/ }));
    expect(onSort).toHaveBeenLastCalledWith('-name');
  });

  it('paginates and disables the edges', async () => {
    const onPage = vi.fn();
    render(<DataTable columns={columns} rows={rows} meta={{ page: 1, limit: 2, total: 5 }} onPage={onPage} />);
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPage).toHaveBeenCalledWith(2);
    expect(screen.getByText(/5 results - page 1 of 3/)).toBeInTheDocument();
  });

  it('shows empty, loading and error states', async () => {
    const { rerender } = render(<DataTable columns={columns} rows={[]} empty="Nobody here" />);
    expect(screen.getByText('Nobody here')).toBeInTheDocument();
    rerender(<DataTable columns={columns} rows={[]} loading />);
    expect(document.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
    const retry = vi.fn();
    rerender(<DataTable columns={columns} rows={[]} error="Boom" onRetry={retry} />);
    expect(screen.getByText('Boom')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalled();
  });

  it('runs row actions from the kebab menu without triggering the row click', async () => {
    const onRowClick = vi.fn();
    const act1 = vi.fn();
    render(<DataTable columns={columns} rows={rows} onRowClick={onRowClick} rowActions={() => [{ label: 'Block', onClick: act1, danger: true }]} />);
    await userEvent.click(screen.getAllByRole('button', { name: 'Row actions' })[0]);
    await userEvent.click(within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Block' }));
    expect(act1).toHaveBeenCalled();
    expect(onRowClick).not.toHaveBeenCalled();
  });
});

describe('ConfirmationDialog', () => {
  it('renders nothing when closed', () => {
    render(<ConfirmationDialog open={false} title="Delete" message="Sure?" onConfirm={() => {}} onCancel={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('confirms and cancels', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<ConfirmationDialog open title="Close room" message="Really close?" confirmLabel="Close it" danger onConfirm={onConfirm} onCancel={onCancel} />);
    expect(screen.getByRole('dialog', { name: 'Close room' })).toHaveTextContent('Really close?');
    await userEvent.click(screen.getByRole('button', { name: 'Close it' }));
    expect(onConfirm).toHaveBeenCalledWith('');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });
  it('requires a reason when asked and passes it on', async () => {
    const onConfirm = vi.fn();
    render(<ConfirmationDialog open title="Block" message="Block user?" confirmLabel="Block" withReason onConfirm={onConfirm} onCancel={() => {}} />);
    const confirm = screen.getByRole('button', { name: 'Block' });
    expect(confirm).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Reason'), ' abuse ');
    await userEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith('abuse');
  });
  it('closes on Escape', async () => {
    const onCancel = vi.fn();
    render(<ConfirmationDialog open title="X" message="m" onConfirm={() => {}} onCancel={onCancel} />);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalled();
  });
});
