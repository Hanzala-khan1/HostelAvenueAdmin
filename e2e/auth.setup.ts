import { mkdirSync, writeFileSync } from 'node:fs';

import { request, test as setup } from '@playwright/test';

import { admin, API, owner, STATE, WEB } from './helpers';

// Log in once per role and share the cookies: the API allows 5 logins / minute per identifier.
for (const [role, acc] of [
  ['owner', owner],
  ['admin', admin],
] as const) {
  setup(`log in as ${role}`, async () => {
    mkdirSync(STATE.dir, { recursive: true });
    if (!acc.id || !acc.pw) {
      writeFileSync(STATE[role], JSON.stringify({ cookies: [], origins: [] }));
      return;
    }
    const ctx = await request.newContext();
    const res = await ctx.post(`${API}/api/v1/auth/login`, {
      headers: { 'Content-Type': 'application/json', Origin: WEB },
      data: { identifier: acc.id, password: acc.pw },
    });
    if (!res.ok()) throw new Error(`${role} login failed: ${res.status()}`);
    await ctx.storageState({ path: STATE[role] });
    await ctx.dispose();
  });
}
