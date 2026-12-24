import { error, json } from '@sveltejs/kit';
import { calibrate } from '#lib/calibrate.ts';
import { getSettings, saveSettings } from '#lib/server/settings.ts';

export const POST = async ({ request, locals }) => {
  if (!locals.user) error(401);
  const body = await request.json().catch(() => null);
  const [factor, start, planned, actual] = ['factor', 'start', 'planned', 'actual'].map((k) => Number(body?.[k] ?? NaN));
  const next = factor >= 0.6 && factor <= 1.8 && actual >= 0 && actual <= 100 ? calibrate(factor, start, planned, actual) : null;
  if (next === null) return json({ factor: null });
  saveSettings(locals.user.id, { ...getSettings(locals.user.id), factor: next });
  return json({ factor: next });
};
