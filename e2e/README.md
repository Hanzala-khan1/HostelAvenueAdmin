# E2E tests

Real browser against the real API (no mocks). Start both first:

```bash
# API (../Hostel Avenue BE) on :4000 with CORS_ORIGINS including http://localhost:3001
npm run build && npm start          # this app on :3001
```

Set test accounts in your shell (never commit them):

| Variable | Used by |
|---|---|
| `E2E_OWNER_ID`, `E2E_OWNER_PW` | owner login, owner flow, keyboard test |
| `E2E_HOSTEL_ID` | an ACTIVE hostel owned by that owner (owner flow, support mode) |
| `E2E_ADMIN_ID`, `E2E_ADMIN_PW` | super admin tests (local seed admin) |
| `E2E_PENDING_HOSTEL_ID` | optional: a hostel in PENDING_APPROVAL to approve |

Then `npm run test:e2e`. Tests whose variables are missing are skipped. The owner flow writes data
(a room, a resident, a payment) — use a local database only.
