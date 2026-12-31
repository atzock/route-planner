import { fail } from '@sveltejs/kit';
import { UserError } from '#lib/server/geocode.ts';
import { CARS } from '#lib/settings.ts';
import { getSettings, savedPlaces, selectCar, tariffs } from '#lib/server/settings.ts';
import { planTrip, type TripInput } from '#lib/server/trip.ts';

export const load = ({ locals }) => {
  const settings = getSettings(locals.user!.id);
  return {
    cars: CARS.map(({ id, name }) => ({ id, name })),
    carId: settings.carId,
    tariffs: tariffs(),
    tariffId: settings.tariffId,
    reserve: settings.reserveSoc,
    places: savedPlaces(locals.user!.id)
  };
};

const clamp = (value: FormDataEntryValue | null, min: number, max: number, fallback: number) => {
  const n = value === null || value === '' ? NaN : Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export const actions = {
  plan: async ({ request, locals }) => {
    const data = await request.formData();
    const text = (v: FormDataEntryValue | null) => String(v ?? '').trim().slice(0, 200);
    const settings = getSettings(locals.user!.id, data.get('car'));
    selectCar(locals.user!.id, settings.carId);
    const all = tariffs();
    const tariff = all.find((t) => t.id === Number(data.get('tariff'))) ?? all.find((t) => t.id === settings.tariffId) ?? all[0];
    const reserve = clamp(data.get('reserve'), 0, 80, settings.reserveSoc);
    // Zwischenziele und ihre Koordinaten gemeinsam filtern, damit sie zusammenpassen.
    const viaPos = data.getAll('via_pos').map(text);
    const vias = data.getAll('via').map((v, i) => ({ text: text(v), pos: viaPos[i] ?? '' })).filter((v) => v.text).slice(0, 5);
    const input: TripInput & { tariffId: number; carId: string } = {
      start: text(data.get('start')),
      ziel: text(data.get('ziel')),
      via: vias.map((v) => v.text),
      viaPos: vias.map((v) => v.pos),
      startPos: text(data.get('start_pos')),
      zielPos: text(data.get('ziel_pos')),
      soc: clamp(data.get('soc'), 0, 100, 80),
      reserve,
      target: Math.max(reserve, clamp(data.get('target'), 0, 90, reserve)),
      temp: data.get('temp') ? clamp(data.get('temp'), -30, 45, 10) : null,
      mobile: data.get('mobile') === 'on',
      depart: data.get('depart') ? clamp(data.get('depart'), Date.now() - 86_400_000, Date.now() + 15 * 86_400_000, Date.now()) : null,
      tariffId: tariff?.id ?? 0,
      carId: settings.carId
    };
    if (!input.start || !input.ziel) return fail(400, { input, error: 'Bitte Start und Ziel angeben.' });
    if (!tariff) return fail(400, { input, error: 'Bitte zuerst in den Einstellungen einen Tarif anlegen.' });
    try {
      return { input, result: await planTrip(input, settings, tariff) };
    } catch (e) {
      if (e instanceof UserError) return fail(422, { input, error: e.message });
      console.error(e);
      return fail(500, { input, error: 'Die Planung ist fehlgeschlagen. Bitte später erneut versuchen.' });
    }
  }
};
