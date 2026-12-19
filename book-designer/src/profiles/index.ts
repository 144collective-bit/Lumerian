import type { PrinterProfile } from './types';
import { ylpA4Hardback } from './ylp-a4-hardback';

export type { PrinterProfile } from './types';

/** Add new printers or trim sizes here. */
export const profiles: Record<string, PrinterProfile> = {
  [ylpA4Hardback.id]: ylpA4Hardback,
};

export const defaultProfileId = ylpA4Hardback.id;

export function getProfile(id: string): PrinterProfile {
  return profiles[id] ?? profiles[defaultProfileId];
}
