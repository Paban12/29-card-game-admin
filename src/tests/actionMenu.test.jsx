import { describe, expect, it, vi, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { faEye, faBan } from '@fortawesome/free-solid-svg-icons';
import { DataTable } from '../components/ui';

const rows = [{ id: '1', name: 'Alice' }, { id: '2', name: 'Bob' }];
const setup = (onView = vi.fn(), onRow = vi.fn()) => render(
  <DataTable columns={[{ key: 'name', label: 'Name' }]} rows={rows} onRowClick={onRow}
    rowActions={(r) => [{ label: 'View details', icon: faEye, onClick: () => onView(r.id) }, { label: 'Block', icon: faBan, danger: true, onClick: () => {} }]} />,
);
const openFirst = async () => { await userEvent.click(screen.getAllByRole('button', { name: 'Row actions' })[0]); return screen.getByRole('menu'); };

afterEach(() => { delete window.matchMedia; vi.restoreAllMocks(); });

describe('action menu', () => {
  it('renders in a portal on body, outside the table, with a fixed icon column and a left aligned label', async () => {
    setup();
    const menu = await openFirst();
    expect(menu.parentElement).toBe(document.body);
    expect(menu.closest('table')).toBeNull();
    const item = screen.getByRole('menuitem', { name: 'View details' });
    expect(item.querySelector('.menu-icon svg')).toBeTruthy();
    expect(item.querySelector('.menu-label').textContent).toBe('View details');
  });

  it('runs the action once, closes, and does not trigger the row click', async () => {
    const onView = vi.fn(); const onRow = vi.fn();
    setup(onView, onRow);
    await openFirst();
    await userEvent.click(screen.getByRole('menuitem', { name: 'View details' }));
    expect(onView).toHaveBeenCalledWith('1');
    expect(onRow).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('moves with the arrow keys, wraps, and Escape closes and returns focus to the button', async () => {
    setup();
    await openFirst();
    await new Promise((r) => requestAnimationFrame(r));
    const [a, b] = screen.getAllByRole('menuitem');
    expect(a).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(b).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(a).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
    expect(b).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(a).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Row actions' })[0]).toHaveFocus();
  });

  it('closes on outside click and on page scroll', async () => {
    setup();
    await openFirst();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
    await openFirst();
    fireEvent.scroll(window);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('flips above the trigger near the bottom of the screen and stays inside the viewport', async () => {
    window.innerHeight = 600; window.innerWidth = 1000;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect() {
      if (this.classList?.contains('dropdown-menu')) return { top: 0, left: 0, width: 220, height: 120, right: 220, bottom: 120 };
      if (this.classList?.contains('dropdown')) return { top: 560, bottom: 590, left: 960, right: 990, width: 30, height: 30 };
      return { top: 0, left: 0, width: 0, height: 0, right: 0, bottom: 0 };
    });
    setup();
    const menu = await openFirst();
    expect(menu).toHaveClass('up');
    expect(parseFloat(menu.style.top)).toBeLessThan(560);
    expect(parseFloat(menu.style.left) + 220).toBeLessThanOrEqual(1000 - 8);
  });

  it('becomes a bottom sheet on phones', async () => {
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    setup();
    const menu = await openFirst();
    expect(menu).toHaveClass('sheet');
    expect(document.querySelector('.dropdown-backdrop')).toBeTruthy();
    await userEvent.click(document.querySelector('.dropdown-backdrop'));
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
