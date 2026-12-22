// In-app replacements for the browser's confirm and alert pop-ups.
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

export function ask(text: string, okLabel = 'OK'): Promise<boolean> {
  return choose(text, okLabel).then((v) => v === true);
}

/**
 * A choice between two real options: true for the first, false for the second, and null when the dialog is
 * dismissed (Escape or a tap outside), so that neither is taken by accident. With `neutral`, neither button
 * starts with focus, so Enter cannot pick one either.
 */
export function choose(text: string, okLabel = 'OK', cancelLabel?: string, neutral = false): Promise<boolean | null> {
  const modal = $('#modal'), ok = $('#modal-ok'), cancel = $('#modal-cancel'), was = cancel.textContent;
  $('#modal-text').textContent = text;
  ok.textContent = okLabel;
  if (cancelLabel) cancel.textContent = cancelLabel;
  modal.hidden = false;
  if (neutral) { const box = modal.firstElementChild as HTMLElement | null; if (box) { box.tabIndex = -1; box.focus(); } } else ok.focus();
  return new Promise((resolve) => {
    const done = (v: boolean | null) => { modal.hidden = true; cancel.textContent = was; ok.onclick = cancel.onclick = modal.onclick = null; window.removeEventListener('keydown', key, true); resolve(v); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } };
    ok.onclick = () => done(true);
    cancel.onclick = () => done(false);
    modal.onclick = (e) => { if (e.target === modal) done(null); };
    window.addEventListener('keydown', key, true);
  });
}

let toastTimer = 0;
/** A line that shows for a moment, with a button ("Undo") when there is something to do about it. */
export function toast(text: string, ms = 2600, act?: { label: string; run: () => void }) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.toggle('acts', !!act);
  if (act) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = act.label;
    b.onclick = () => { clearTimeout(toastTimer); t.classList.remove('show', 'acts'); act.run(); };
    t.append(' ', b);
  }
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('show'), ms);
}
/** A toast nobody asked for just now (a badge, the app saved for offline use): it waits while one with a button shows,
 *  so that it does not take the "Undo" away. */
export function notice(text: string, ms?: number) {
  const c = $('#toast').classList;
  if (c.contains('show') && c.contains('acts')) window.setTimeout(() => notice(text, ms), 1000); else toast(text, ms);
}
