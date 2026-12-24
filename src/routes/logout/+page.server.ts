import { redirect } from '@sveltejs/kit';
import { logout, SESSION_COOKIE } from '#lib/server/auth.ts';

export const load = () => redirect(303, '/');

export const actions = {
  default: ({ cookies }) => {
    const token = cookies.get(SESSION_COOKIE);
    if (token) logout(token);
    cookies.delete(SESSION_COOKIE, { path: '/' });
    redirect(303, '/login');
  }
};
