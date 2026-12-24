import { error, json } from '@sveltejs/kit';
import { addTrip } from '#lib/server/trips.ts';

export const POST = async ({ request, locals }) => {
  if (!locals.user) error(401);
  // Nur JSON: fremde Seiten können das nicht ohne Vorabanfrage senden.
  if (!request.headers.get('content-type')?.startsWith('application/json')) error(415);
  const ok = addTrip(locals.user.id, await request.json().catch(() => null));
  return json({ ok }, { status: ok ? 200 : 400 });
};
