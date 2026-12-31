export const WEATHER_TTL_SECONDS = 15 * 60;

/**
 * Cheia de cache pentru o locatie, valabila doar in intervalul curent de 15 minute.
 *
 * `unstable_cache` cu `revalidate` returneaza datele expirate la prima cerere de
 * dupa expirare si le innoieste abia in fundal. La o aplicatie deschisa rar, asta
 * inseamna date vechi de ore. Cu intervalul in cheie, un interval nou nu gaseste
 * nimic in cache, deci cererea asteapta datele proaspete.
 */
export function weatherCacheKey(
  lat: number,
  lon: number,
  now: number = Date.now(),
): string {
  const slot = Math.floor(now / (WEATHER_TTL_SECONDS * 1000));
  return `weather-${lat.toFixed(3)}-${lon.toFixed(3)}-${slot}`;
}
