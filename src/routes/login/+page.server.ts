import { fail, redirect } from '@sveltejs/kit';
import { login, rateLimited, SESSION_COOKIE, SESSION_SECONDS } from '#lib/server/auth.ts';

export const load = ({ locals }) => {
  if (locals.user) redirect(303, '/');
};

export const actions = {
  default: async ({ request, cookies, url, getClientAddress }) => {
    const form = await request.formData();
    const name = String(form.get('name') ?? '').trim().slice(0, 100);
    const password = String(form.get('password') ?? '').slice(0, 200);
    // Hinter Cloudflare steht die echte Adresse in CF-Connecting-IP. Das Limit je
    // Benutzername gilt zusätzlich, falls jemand den Header fälscht.
    const ip = request.headers.get('cf-connecting-ip') ?? getClientAddress();
    if (rateLimited([[`ip:${ip}`, 10], [`user:${name.toLowerCase()}`, 20]]))
      return fail(429, { error: 'Zu viele Versuche. Bitte in 15 Minuten erneut probieren.', name });
    const token = await login(name, password);
    if (!token) return fail(401, { error: 'Benutzername oder Passwort ist falsch.', name });
    cookies.set(SESSION_COOKIE, token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: url.protocol === 'https:',
      maxAge: SESSION_SECONDS
    });
    redirect(303, '/');
  }
};
