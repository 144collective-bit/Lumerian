// Shared display preferences for dates and times.
export const ui = { h24: false };
/** Spread into toLocale* options so every clock follows the 24-hour setting. */
export const hc = (): Intl.DateTimeFormatOptions => (ui.h24 ? { hourCycle: 'h23' } : {});
/** A time as the place writes it: "7:00 AM", or "07:00" by the 24-hour clock. */
export const clock = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: ui.h24 ? '2-digit' : 'numeric', minute: '2-digit', ...hc() });
