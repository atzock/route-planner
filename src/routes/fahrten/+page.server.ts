import { CARS } from '#lib/settings.ts';
import { getSettings } from '#lib/server/settings.ts';
import { changeTrip, listTrips } from '#lib/server/trips.ts';

export const load = ({ locals }) => {
  const cars = CARS.map(({ id, name }) => {
    const { factor, chargeTimeFactor } = getSettings(locals.user!.id, id);
    return { id, name, factor, chargeFactor: chargeTimeFactor };
  });
  return { trips: listTrips(locals.user!.id), cars };
};

const value = (v: FormDataEntryValue | undefined, max: number) => {
  const n = Number(String(v ?? '').replace(',', '.') || NaN);
  return n >= 0 && n <= max ? n : null;
};

export const actions = {
  save: async ({ request, locals }) => {
    const data = await request.formData();
    const [starts, arrivals, minutes] = ['start', 'arrive', 'minutes'].map((k) => data.getAll(k));
    const values = arrivals.slice(0, 30).map((v, i) => {
      const arrive = value(v, 100);
      // Die Startwerte sind vorausgefüllt und zählen nur zusammen mit einer echten Angabe.
      const start = value(starts[i], 100);
      return { start, arrive, minutes: value(minutes[i], 600) };
    });
    const empty = values.every((v) => v.arrive === null && v.minutes === null);
    changeTrip(locals.user!.id, Number(data.get('id')), empty ? [] : values);
    return { saved: Number(data.get('id')) };
  },

  delete: async ({ request, locals }) => {
    changeTrip(locals.user!.id, Number((await request.formData()).get('id')), null);
    return { saved: 0 };
  }
};
