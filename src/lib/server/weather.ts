/** Temperaturen entlang der Route von Open-Meteo (CC BY 4.0, nur nicht-kommerziell). */
export async function temperatures(
  samples: { lat: number; lon: number; afterS: number }[]
): Promise<number[] | null> {
  const q = new URLSearchParams({
    latitude: samples.map((s) => s.lat.toFixed(3)).join(','),
    longitude: samples.map((s) => s.lon.toFixed(3)).join(','),
    hourly: 'temperature_2m',
    forecast_days: '3',
    timeformat: 'unixtime'
  });
  try {
    const res = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const body = await res.json();
    const places = Array.isArray(body) ? body : [body];
    const now = Date.now() / 1000;
    const values = places.map((place, i) => {
      const t = now + samples[i].afterS;
      const index = place.hourly.time.findIndex((h: number) => h + 3600 > t);
      return place.hourly.temperature_2m[index];
    });
    return values.every((v) => typeof v === 'number') ? values : null;
  } catch {
    return null;
  }
}
