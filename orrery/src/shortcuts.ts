// Keyboard shortcuts for the whole app, and a sheet that lists them (opened with "?", or the "?" on Home's bar of sections).
// A key does nothing while the person is typing, while a modifier is held, or while a dialog of its own is open.

export interface ShortcutHooks {
  /** Goes to Home. */
  home(): void;
  /** Opens one of the dock's sheets (toggling it if it is already open). */
  sheet(name: string): void;
  /** Scrolls Home to one of its sections, if Home is showing; false if it is not. */
  jump(id: string): boolean;
}

const KEYS: [string, string, string][] = [
  // key, what it does, the action
  ['H', 'Home', 'home'],
  ['T', 'Today', 'sheet:today'],
  ['S', 'Sky', 'sheet:sky'],
  ['C', 'Calendar', 'sheet:calendar'],
  ['A', 'Arcana', 'sheet:arcana'],
  ['M', 'Me', 'sheet:me'],
  [',', 'Settings', 'sheet:settings'],
  ['/', 'Add to your calendar', 'quick'],
  ['1–7', 'Jump to a section of Home', ''],
  ['?', 'This list', 'keys'],
  ['Esc', 'Close', ''],
];
const SECTIONS = ['h-sky', 'h-worlds', 'h-cal', 'h-today', 'h-practice', 'h-library', 'h-explore'];

let sheetEl: HTMLDialogElement | null = null;

/** Opens the sheet of shortcuts. */
export function showKeys() {
  if (!sheetEl) {
    sheetEl = document.createElement('dialog');
    sheetEl.className = 'kb-sheet';
    sheetEl.setAttribute('aria-label', 'Keyboard shortcuts');
    sheetEl.innerHTML = `<div class="kb-in"><header><h3>Keyboard shortcuts</h3><button type="button" class="kb-x" aria-label="Close">×</button></header>
      <ul>${KEYS.map(([k, what]) => `<li><span>${what}</span><kbd>${k}</kbd></li>`).join('')}</ul>
      <p>Shortcuts rest while you type in a box.</p></div>`;
    sheetEl.addEventListener('click', (e) => { if (e.target === sheetEl || (e.target as HTMLElement).closest('.kb-x')) sheetEl!.close(); });
    document.body.append(sheetEl);
  }
  if (!sheetEl.open) sheetEl.showModal();
}

export function initShortcuts(hooks: ShortcutHooks) {
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || t.closest('input, textarea, select, [contenteditable]'))) return;
    if (document.querySelector('dialog[open]:not(.kb-sheet)')) return;
    const k = e.key;
    if (k === '?') { e.preventDefault(); if (sheetEl?.open) sheetEl.close(); else showKeys(); return; }
    if (sheetEl?.open) return;
    if (/^[1-7]$/.test(k)) { if (hooks.jump(SECTIONS[Number(k) - 1])) e.preventDefault(); return; }
    if (k === '/') {
      e.preventDefault(); hooks.home();
      requestAnimationFrame(() => { const i = document.querySelector<HTMLInputElement>('.page:not([hidden]) [data-qa-in]'); if (i) { const more = i.closest('details'); if (more) more.open = true; i.scrollIntoView({ block: 'center', behavior: 'smooth' }); i.focus({ preventScroll: true }); } });
      return;
    }
    const hit = KEYS.find(([key]) => key.toLowerCase() === k.toLowerCase() && key.length === 1);
    if (!hit || !hit[2]) return;
    e.preventDefault();
    if (hit[2] === 'home') hooks.home();
    else if (hit[2].startsWith('sheet:')) hooks.sheet(hit[2].slice(6));
  });
}
