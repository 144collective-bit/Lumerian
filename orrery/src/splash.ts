// When the opening splash leaves. Its sweep is drawn by CSS from the first paint and takes 1.5 s, so the splash is
// timed from when the page opened, not from when this script arrived: on a fast connection it still plays out in
// full, and on a slow one, where it has already been showing while the script downloaded, the app comes straight in.
/** time (performance.now(), ms) at which the splash starts to fade */
export const splashLeaves = Math.max(performance.now(), 1600);
