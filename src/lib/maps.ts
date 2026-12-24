/** Baut Google-Maps-Links. Passen nicht alle Zwischenziele in einen, werden es mehrere Etappen. */
export function mapsLinks(points: string[], maxWaypoints: number): string[] {
  const links: string[] = [];
  for (let start = 0; start < points.length - 1; start += maxWaypoints + 1) {
    const part = points.slice(start, start + maxWaypoints + 2);
    const params = new URLSearchParams({ api: '1', origin: part[0], destination: part[part.length - 1] });
    if (part.length > 2) params.set('waypoints', part.slice(1, -1).join('|'));
    params.set('travelmode', 'driving');
    links.push(`https://www.google.com/maps/dir/?${params}`);
  }
  return links;
}
