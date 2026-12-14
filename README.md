# 29 Cards - Admin Dashboard

React 18 + Vite (JavaScript), React Router, Redux Toolkit, Axios, socket.io-client, Recharts, SCSS, Font Awesome, react-toastify.

## Install & run

```bash
cd admin-app
cp .env.example .env     # adjust URLs if needed
npm install
npm run dev              # http://localhost:5174
npm run build            # production build in dist/
npm test                 # Vitest + React Testing Library
```

Backend must run on `VITE_API_URL` (default `http://localhost:4000/api`) and Socket.IO on `VITE_SOCKET_URL`.
Default login (seed): `admin@29cards.local` / `Admin@12345`.

## Structure

- `src/api` Axios instance (token attach, single-flight refresh, central error toasts) and per-domain API modules.
- `src/features/*` Redux slices. `src/store` store and root reducer.
- `src/socket/adminSocketClient.js` maps `dashboardUpdated`, `onlinePlayersUpdated`, `roomStatusUpdated`, `activeGameUpdated`, `robotStatusUpdated` to Redux actions.
- `src/components` layout, `Can`, `ProtectedRoute`, tables, drawer, modal, charts.
- `src/pages` Login, Dashboard, Users, Rooms, Games, Reports, Robots, Roles, Settings, Audit logs.

## Permissions

UI is gated by `<Can permission="users.edit">` and `<ProtectedRoute permission="...">`. SUPER_ADMIN passes every check; others use the `permissions[]` returned at login. The UI offers no way to view hands or alter bids, cards or scores.
