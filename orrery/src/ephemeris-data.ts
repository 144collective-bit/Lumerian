// Fetches the Swiss Ephemeris tables (Chiron, the asteroids, the mean node and Lilith) once.
// Positions are usable straight away; until this resolves, those bodies come from the built-in fallback.
import url from './data/ephem.bin?url';
import { loadEphemeris } from './ephemeris';

export const ephemerisReady: Promise<boolean> = fetch(url)
  .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
  .then((b) => { loadEphemeris(b); return true; })
  .catch(() => false);
