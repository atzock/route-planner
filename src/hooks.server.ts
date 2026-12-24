import { redirect } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import { SESSION_COOKIE, sessionUser } from '#lib/server/auth.ts';

export const handle: Handle = async ({ event, resolve }) => {
  const token = event.cookies.get(SESSION_COOKIE);
  event.locals.user = token ? sessionUser(token) : null;
  // Alles außer der Login-Seite braucht eine Sitzung, auch Form-Actions.
  if (!event.locals.user && event.url.pathname !== '/login') redirect(303, '/login');
  const response = await resolve(event);
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Referrer-Policy', 'same-origin');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  return response;
};
