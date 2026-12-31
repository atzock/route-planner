import { fail } from '@sveltejs/kit';
import { parseCurve } from '#lib/charging.ts';
import { CARS, FIELDS, findCar, resolveSettings } from '#lib/settings.ts';
import { db } from '#lib/server/db.ts';
import { getSettings, savedPlaces, saveSettings, tariffs } from '#lib/server/settings.ts';

// Das bearbeitete Auto steht als ?auto= in der Adresse, sonst gilt das zuletzt gewählte.
export const load = ({ locals, url }) => {
  const settings = getSettings(locals.user!.id, url.searchParams.get('auto'));
  const imported = db().prepare("SELECT value FROM meta WHERE key = 'stations_imported'").get();
  return {
    settings,
    car: findCar(settings.carId)!,
    cars: CARS.map(({ id, name }) => ({ id, name })),
    tariffs: tariffs(),
    places: savedPlaces(locals.user!.id),
    stations: Number(db().prepare('SELECT COUNT(*) AS n FROM stations').get()!.n),
    imported: imported ? new Date(Number(imported.value)).toLocaleDateString('de-DE') : null
  };
};

const number = (v: FormDataEntryValue | null) => Number(String(v ?? '').replace(',', '.') || NaN);

export const actions = {
  vehicle: async ({ request, locals, url }) => {
    const data = await request.formData();
    const settings = getSettings(locals.user!.id, url.searchParams.get('auto'));
    for (const field of FIELDS) {
      const value = number(data.get(field.key));
      if (!(value >= field.min && value <= field.max))
        return fail(400, { error: `${field.label}: Wert zwischen ${field.min} und ${field.max} nötig.` });
      settings[field.key] = value;
    }
    const curve = String(data.get('curve') ?? '').trim();
    if (!parseCurve(curve)) return fail(400, { error: 'Ladekurve: aufsteigende Paare wie „0:60, 50:95, 100:15“.' });
    settings.curve = curve;
    settings.blockedOperators = String(data.get('blockedOperators') ?? '').slice(0, 2000);
    settings.tariffId = number(data.get('tariffId')) || settings.tariffId;
    saveSettings(locals.user!.id, settings);
    return { saved: true };
  },

  // Gemeinsame Werte und dieses Auto. Die Werte der anderen Autos bleiben.
  reset: ({ locals, url }) => {
    const { carId } = getSettings(locals.user!.id, url.searchParams.get('auto'));
    saveSettings(locals.user!.id, resolveSettings({}, carId));
    return { saved: true };
  },

  place: async ({ request, locals }) => {
    const data = await request.formData();
    const userId = locals.user!.id;
    if (data.get('delete')) {
      db().prepare('DELETE FROM places WHERE id = ? AND user_id = ?').run(number(data.get('delete')), userId);
      return { saved: true };
    }
    const text = (key: string, max: number) => String(data.get(key) ?? '').trim().slice(0, max);
    const [name, label, pos] = [text('name', 30), text('place', 200), text('place_pos', 40)];
    if (!name || !label) return fail(400, { error: 'Bitte Namen und Adresse angeben.' });
    if (savedPlaces(userId).length >= 12) return fail(400, { error: 'Mehr als 12 Orte sind nicht möglich.' });
    db().prepare('INSERT INTO places (user_id, name, label, pos) VALUES (?, ?, ?, ?)').run(userId, name, label, pos);
    return { saved: true };
  },

  tariff: async ({ request }) => {
    const data = await request.formData();
    const id = number(data.get('id'));
    if (data.get('delete')) {
      db().prepare('DELETE FROM tariffs WHERE id = ?').run(id);
      return { saved: true };
    }
    const name = String(data.get('name') ?? '').trim().slice(0, 100);
    const ownMatch = String(data.get('own_match') ?? '').trim().slice(0, 100);
    const prices = ['price_own', 'price_roaming', 'monthly_fee'].map((k) => number(data.get(k)));
    if (!name || !ownMatch || !prices.every((p) => p >= 0 && p < 1000))
      return fail(400, { error: 'Bitte Name, Betreibername und gültige Preise angeben.' });
    if (id)
      db()
        .prepare('UPDATE tariffs SET name = ?, own_match = ?, price_own = ?, price_roaming = ?, monthly_fee = ? WHERE id = ?')
        .run(name, ownMatch, ...prices, id);
    else
      db()
        .prepare('INSERT INTO tariffs (name, own_match, price_own, price_roaming, monthly_fee) VALUES (?, ?, ?, ?, ?)')
        .run(name, ownMatch, ...prices);
    return { saved: true };
  }
};
