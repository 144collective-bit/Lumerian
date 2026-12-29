/** Small settings kept in this browser, or until the page closes where it keeps nothing. */
const here = new Map<string, string>();

export function remembered<T>(key: string, otherwise: T): T {
  let s: string | null | undefined;
  try {
    s = localStorage.getItem(`book-designer:${key}`);
  } catch { /* nothing is kept here */ }
  s ??= here.get(key);
  if (s == null) return otherwise;
  try {
    return JSON.parse(s) as T;
  } catch {
    return otherwise;
  }
}
export function remember(key: string, value: unknown): void {
  const s = JSON.stringify(value);
  here.set(key, s);
  try {
    localStorage.setItem(`book-designer:${key}`, s);
  } catch { /* it lasts until the page closes */ }
}
