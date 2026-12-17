import createMiddleware from 'next-intl/middleware';

import { routing } from './i18n/routing';

// Locale routing only. Auth is not checked here: the access cookie (`ha_at`) lives 15 min and the
// refresh cookie is scoped to the API's /auth path, so a cookie-presence check would log people out
// too early. The client <AuthGate> calls GET /me (with one silent refresh) and redirects to
// /login?next=… when the session is really gone. The API is always the authority.
export default createMiddleware(routing);

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
