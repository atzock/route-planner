/** Ort und Straße aus einer Registeradresse wie "Weg 1, 12345 Ort". */
export function splitAddress(address: string): { town: string; street: string } {
  const comma = address.lastIndexOf(',');
  const town = address.slice(comma + 1).trim().replace(/^\d{5}\s*/, '');
  return { town: town || address, street: comma > 0 ? address.slice(0, comma).trim() : '' };
}

/** „München Hauptbahnhof, Munich, BY, Germany“ → Name groß, Rest klein. Koordinaten bleiben ganz. */
export function splitLabel(label: string): { title: string; detail: string } {
  if (/^-?\d/.test(label)) return { title: label, detail: '' };
  const [title, ...rest] = label.split(',').map((p) => p.trim());
  return { title, detail: rest.filter((p) => p !== 'Germany' && p !== 'Deutschland' && !/^[A-Z]{2}$/.test(p)).join(', ') };
}

/** Gemeinsame Anfangswörter (z. B. „EnBW mobility+“), damit die Auswahl nur den Unterschied zeigt. */
export function commonPrefix(names: string[]): string {
  if (names.length < 2) return '';
  const words = names.map((n) => n.split(' '));
  let i = 0;
  while (words.every((w) => w.length > i + 1 && w[i] === words[0][i])) i++;
  return words[0].slice(0, i).join(' ');
}
