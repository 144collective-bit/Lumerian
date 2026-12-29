import { effect, signal } from '@preact/signals';

/** The designer's two looks. The choice is kept in this browser; until there is one, it follows the page or the device. */
export type Theme = 'dark' | 'light';
const KEY = 'book-designer:theme';

function first(): Theme {
  try {
    const kept = localStorage.getItem(KEY);
    if (kept === 'dark' || kept === 'light') return kept;
  } catch { /* nothing is kept here */ }
  const around = document.documentElement.dataset.theme;
  if (around === 'dark' || around === 'light') return around;
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export const theme = signal<Theme>(first());
effect(() => void (document.documentElement.dataset.look = theme.value));

export function switchTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem(KEY, theme.value);
  } catch { /* the choice lasts until the page closes */ }
}
