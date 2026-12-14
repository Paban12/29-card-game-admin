import { describe, it, expect } from 'vitest';
import { toSeries } from '../features/dashboard/dashboardSlice';
import { flattenUser } from '../features/users/usersSlice';

// Fixtures mirror real backend responses (see scripts/probe-admin.js).
describe('admin backend adapters', () => {
  it('turns column-oriented charts into row series', () => {
    const s = toSeries({ labels: ['2026-12-01', '2026-12-02'], registrations: [1, 2], games: [0, 3], robotActions: [5, 6] });
    expect(s.registrations).toEqual([{ date: '12-01', registrations: 1 }, { date: '12-02', registrations: 2 }]);
    expect(s.games[1].games).toBe(3);
    expect(toSeries(undefined).registrations).toEqual([]);
  });

  it('flattens user profile fields', () => {
    const u = flattenUser({ id: 'u1', username: 'frank', profile: { displayName: 'Frank', gamesPlayed: 2 } });
    expect(u).toMatchObject({ displayName: 'Frank', gamesPlayed: 2, username: 'frank' });
  });
});
