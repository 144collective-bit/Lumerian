// Where the Swiss Ephemeris blocks come from: public/data/ephem/<year>.bin, fetched on first use.
// Works from the page and from the calculation worker (which lives one folder down, in assets/).
import { setEphemerisSource, ensureEphemeris, blockFile } from './ephemeris';

const base = typeof document !== 'undefined' ? new URL('data/ephem/', document.baseURI) : new URL('../data/ephem/', self.location.href);
setEphemerisSource((b) => fetch(new URL(blockFile(b), base)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))));

/** Resolves once the blocks around today are loaded. */
export const ephemerisReady: Promise<void> = ensureEphemeris(Date.now() - 400 * 864e5, Date.now() + 400 * 864e5);
