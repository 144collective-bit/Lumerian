/**
 * The designer as a private page on claude.ai (`npm run build:page`). The page runs in a sandboxed frame, which
 * has no print window and no pop-ups, and saves a file only through the page's own `downloads` capability.
 */
export const HOSTED = import.meta.env.MODE === 'page';

interface Downloads { save(r: { filename: string; data: Blob }): Promise<{ status: string }> }
type Host = { use(name: string): Promise<Downloads | null> };

const REFUSED: Record<string, string> = {
  declined: 'The file was not saved.',
  too_large: 'This book is too big to save here. Save it from a computer.',
  rate_limited: 'A save is already waiting. Finish that one, then try again.',
  host_unavailable: 'This app cannot save files. Open the page in a web browser on a computer.',
};

/** Offer a file through the page's host. Throws, in plain words, when it was not saved. */
export async function hostSave(blob: Blob, filename: string): Promise<void> {
  const host = (globalThis as { claude?: Host }).claude;
  const downloads = await host?.use('downloads').catch(() => null);
  if (!downloads) throw new Error('Files cannot be saved from this view. Open the page on claude.ai in a web browser.');
  try {
    await downloads.save({ filename, data: blob });
  } catch (err) {
    throw new Error(REFUSED[(err as { code?: string })?.code ?? ''] ?? 'The file could not be saved here. Try again.');
  }
}
