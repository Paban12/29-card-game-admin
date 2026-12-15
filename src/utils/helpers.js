import { createAsyncThunk } from '@reduxjs/toolkit';

/** Build an async thunk whose rejection payload is a plain error message. */
export const apiThunk = (type, fn) =>
  createAsyncThunk(type, async (arg, { rejectWithValue }) => {
    try {
      return await fn(arg);
    } catch (e) {
      return rejectWithValue(e?.message || 'Request failed', { fieldErrors: e?.errors, status: e?.status });
    }
  });

export const fmtDate = (v) => {
  if (!v) return '-';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString();
};

export const fmtNum = (v) => (typeof v === 'number' ? v.toLocaleString() : v ?? 0);

export const unwrapList = (payload) => {
  const d = payload?.data;
  const items = Array.isArray(d) ? d : d?.items || d?.rows || [];
  const meta = payload?.meta || d?.meta || null;
  return { items, meta };
};

export const ALL_PERMISSIONS = [
  'dashboard.view', 'users.view', 'users.edit', 'users.block', 'rooms.view', 'rooms.manage',
  'games.view', 'games.manage', 'reports.view', 'reports.export', 'settings.view', 'settings.edit',
  'robots.manage', 'roles.manage', 'audit.view', 'staff.view', 'staff.manage', 'broadcast.view', 'broadcast.send', 'wallet.adjust',
];

export const ROLES = ['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'SUPPORT'];
