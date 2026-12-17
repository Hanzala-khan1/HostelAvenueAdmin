/** Master-data name in the UI language. */
export function localName(item: { nameEn: string; nameUr: string }, locale: string): string {
  return locale === 'ur' ? item.nameUr || item.nameEn : item.nameEn;
}

/** OpenStreetMap link for a pin (review only; no map tiles are loaded here). */
export function osmUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
}

/** `<input type=number>` value → integer or undefined. */
export function toInt(value: string): number | undefined {
  if (value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : undefined;
}
