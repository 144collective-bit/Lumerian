// The public side of a profile: a name, a level, a streak, badges and the deck, and nothing else. It leaves the device
// only when its owner turns the profile public. What comes back from a link was written by someone else, so `readFace`
// keeps only what it knows and can check.
import { DECK } from '../correspondences';
import { loadProgress, dayKey, streak, type Progress } from '../progress';
import { learnOf, levelOf, stageOf, type Stage } from '../learn/state';
import { BADGES } from '../achievements';

export interface Face { level: number; streak: number; badges: string[]; cards: Record<string, Exclude<Stage, 'unmet'>> }
const STAGES = ['met', 'colour', 'gold'];

export function makeFace(p: Progress = loadProgress(), now = new Date()): Face {
  const l = learnOf(p);
  return {
    level: levelOf(l.xp), streak: streak(dayKey(now), p).count,
    badges: BADGES.filter((b) => p.badges[b.id]).map((b) => b.id),
    cards: Object.fromEntries(Object.entries(l.cards).map(([slug, c]) => [slug, stageOf(c)])) as Face['cards'],
  };
}

const whole = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);
export function readFace(raw: unknown): Face {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, cards = (r.cards && typeof r.cards === 'object' ? r.cards : {}) as Record<string, unknown>;
  return {
    level: Math.max(1, whole(r.level, 999)), streak: whole(r.streak, 9999),
    badges: Array.isArray(r.badges) ? BADGES.filter((b) => (r.badges as unknown[]).includes(b.id)).map((b) => b.id) : [],
    cards: Object.fromEntries(DECK.filter((c) => STAGES.includes(cards[c.slug] as string)).map((c) => [c.slug, cards[c.slug]])) as Face['cards'],
  };
}
export const HANDLE = /^[0-9a-f]{16}$/;
