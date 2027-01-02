// The public side of a profile: a name, a level, a streak, badges and the deck, the rank in each course if its owner has
// agreed to show it, and nothing else. It leaves the device only when its owner turns the profile public. What comes back from a link was written by someone else, so `readFace`
// keeps only what it knows and can check.
import { DECK } from '../correspondences';
import { loadProgress, dayKey, streak, type Progress } from '../progress';
import { learnOf, levelOf, stageOf, type Stage } from '../learn/state';
import { COURSES, rankSteps, type RankSteps } from '../learn/ranks';
import { BADGES } from '../achievements';

export interface Face { level: number; streak: number; badges: string[]; cards: Record<string, Exclude<Stage, 'unmet'>>; ranks?: RankSteps }
const STAGES = ['met', 'colour', 'gold'];

/** Whether the owner has agreed to show the rank in each course. Read as it is stored, so that syncing need not load the profile sheet. */
const agreed = (): boolean => { try { return JSON.parse(localStorage.getItem('orrery.profile') ?? '{}')?.ranks === true; } catch { return false; } };

export function makeFace(p: Progress = loadProgress(), now = new Date(), ranks = agreed()): Face {
  const l = learnOf(p);
  return {
    level: levelOf(l.xp), streak: streak(dayKey(now), p).count,
    badges: BADGES.filter((b) => p.badges[b.id]).map((b) => b.id),
    cards: Object.fromEntries(Object.entries(l.cards).map(([slug, c]) => [slug, stageOf(c)])) as Face['cards'],
    ...(ranks ? { ranks: rankSteps(l) } : {}),
  };
}

const whole = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);
export function readFace(raw: unknown): Face {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, cards = (r.cards && typeof r.cards === 'object' ? r.cards : {}) as Record<string, unknown>, told = (r.ranks && typeof r.ranks === 'object' ? r.ranks : {}) as Record<string, unknown>;
  const ranks: RankSteps = Object.fromEntries(COURSES.filter((c) => Number.isInteger(told[c.id]) && c.ranks[told[c.id] as number]).map((c) => [c.id, told[c.id]]));
  return {
    level: Math.max(1, whole(r.level, 999)), streak: whole(r.streak, 9999),
    badges: Array.isArray(r.badges) ? BADGES.filter((b) => (r.badges as unknown[]).includes(b.id)).map((b) => b.id) : [],
    cards: Object.fromEntries(DECK.filter((c) => STAGES.includes(cards[c.slug] as string)).map((c) => [c.slug, cards[c.slug]])) as Face['cards'],
    ...(Object.keys(ranks).length ? { ranks } : {}),
  };
}
export const HANDLE = /^[0-9a-f]{16}$/;
