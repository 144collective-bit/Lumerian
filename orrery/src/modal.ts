// In-app replacements for the browser's confirm and alert pop-ups.
const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

export function ask(text: string, okLabel = 'OK'): Promise<boolean> {
  const modal = $('#modal'), ok = $('#modal-ok'), cancel = $('#modal-cancel');
  $('#modal-text').textContent = text;
  ok.textContent = okLabel;
  modal.hidden = false;
  ok.focus();
  return new Promise((resolve) => {
    const done = (v: boolean) => { modal.hidden = true; ok.onclick = cancel.onclick = modal.onclick = null; window.removeEventListener('keydown', key, true); resolve(v); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } };
    ok.onclick = () => done(true);
    cancel.onclick = () => done(false);
    modal.onclick = (e) => { if (e.target === modal) done(false); };
    window.addEventListener('keydown', key, true);
  });
}

let toastTimer = 0;
export function toast(text: string) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.classList.remove('show'), 2600);
}
