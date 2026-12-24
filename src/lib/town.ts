/** Ort und Straße aus einer Registeradresse wie "Weg 1, 12345 Ort". */
export function splitAddress(address: string): { town: string; street: string } {
  const comma = address.lastIndexOf(',');
  const town = address.slice(comma + 1).trim().replace(/^\d{5}\s*/, '');
  return { town: town || address, street: comma > 0 ? address.slice(0, comma).trim() : '' };
}
