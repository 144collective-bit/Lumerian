// The Library dresses in the style and typeface chosen in the orrery's Settings, which are saved in
// orrery.prefs on this device. A change made in the orrery in another tab is followed here at once.
import { applyFace } from '../fonts';

export const STYLES = ['lumerian', 'observatory', 'alchemical', 'neon'] as const;
export type Style = (typeof STYLES)[number];
const BG: Record<Style, string> = { lumerian: '#000000', observatory: '#04060c', alchemical: '#05040a', neon: '#06030d' };

function read(): { theme: Style; face: string } {
  let p: { theme?: string; face?: string } = {};
  try { p = JSON.parse(localStorage.getItem('orrery.prefs') ?? '{}') ?? {}; } catch { /* use the defaults */ }
  const theme = (STYLES as readonly string[]).includes(p.theme ?? '') ? (p.theme as Style) : 'lumerian';
  return { theme, face: p.face ?? 'engraved' };
}

/** Apply the orrery's style and typeface. Returns the style. */
export function applyStyle(): Style {
  const { theme, face } = read();
  const root = document.documentElement;
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BG[theme]);
  void applyFace(face);
  return theme;
}

/** Call back when the style is changed in the orrery (in another tab or window). */
export function onStyleChange(f: (s: Style) => void) {
  addEventListener('storage', (e) => {
    if (e.key !== 'orrery.prefs') return;
    const before = document.documentElement.dataset.theme;
    const now = applyStyle();
    if (now !== before) f(now);
  });
}
