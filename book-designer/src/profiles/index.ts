import type { PrinterProfile } from './types';
import { ylpA4Hardback } from './ylp-a4-hardback';

export type { PrinterProfile } from './types';

/** Printer specifications taken from a printer's own templates. Add new printers here. */
export const profiles: Record<string, PrinterProfile> = {
  [ylpA4Hardback.id]: ylpA4Hardback,
};

export const defaultProfileId = ylpA4Hardback.id;

export function getProfile(id: string): PrinterProfile {
  return profiles[id] ?? profiles[defaultProfileId];
}

/**
 * Trim sizes offered when starting a book. Only `verified` sizes come straight
 * from a printer template; the rest reuse that printer's bleed, quiet-area and
 * cover-wrap rules on a different page size and must be checked with the printer.
 */
export interface SizePreset {
  label: string;
  profileId: string;
  trim?: { w: number; h: number };
  verified: boolean;
  note: string;
}

export const sizePresets: SizePreset[] = [
  { label: 'A4 portrait · 210 × 297 mm', profileId: ylpA4Hardback.id, verified: true, note: 'YouLovePrint hardback template' },
  { label: 'A4 landscape · 297 × 210 mm', profileId: ylpA4Hardback.id, trim: { w: 297, h: 210 }, verified: false, note: 'YouLovePrint rules, check size with the printer' },
  { label: 'Square · 210 × 210 mm', profileId: ylpA4Hardback.id, trim: { w: 210, h: 210 }, verified: false, note: 'YouLovePrint rules, check size with the printer' },
  { label: 'Large square · 297 × 297 mm', profileId: ylpA4Hardback.id, trim: { w: 297, h: 297 }, verified: false, note: 'YouLovePrint rules, check size with the printer' },
  { label: 'A5 portrait · 148 × 210 mm', profileId: ylpA4Hardback.id, trim: { w: 148, h: 210 }, verified: false, note: 'YouLovePrint rules, check size with the printer' },
];

/** A profile with a book's custom trim applied. Cover boards keep the printer's overhang. */
export function resolveProfile(profileId: string, customTrim?: { w: number; h: number }): PrinterProfile {
  const base = getProfile(profileId);
  if (!customTrim || (customTrim.w === base.trim.w && customTrim.h === base.trim.h)) return base;
  const overW = base.cover.board.w - base.trim.w;
  const overH = base.cover.board.h - base.trim.h;
  return {
    ...base,
    id: `${base.id}:${customTrim.w}x${customTrim.h}`,
    name: `${customTrim.w} × ${customTrim.h} mm (custom)`,
    trim: { ...customTrim },
    cover: { ...base.cover, board: { w: customTrim.w + overW, h: customTrim.h + overH } },
  };
}
