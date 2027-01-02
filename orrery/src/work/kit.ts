// The kit every lesson is made with: its types and the makers that all units share. It stands apart from course.ts so that
// new lesson files can use it, and imports nothing from there.
import type { Any, El, Metal, Op, Prin, Qual, Stage, Sub, TURNS } from './facts';
import type { Key } from './keys';
import type { From } from './sources';
import type { Still } from './stills';
import type { Fig } from './vessels';

export type Rng = () => number;
export interface Opt { label: string; /** An element's flask, or its sign, shown with the words or in place of them. */ el?: Sub; sign?: El; /** A quality, with a drop of its light. */ q?: Qual; /** A metal, or the planet of one, as a small picture. */ m?: Metal; orb?: Metal; /** A colour of the Work, with its vessel. */ st?: Stage; /** An operation, with its glassware; a sign of the zodiac. */ op?: Op; zo?: string; /** One of the seven principles, with its drawing. */ ky?: Key }
export type Ex =
  /** Something new: with the wheel, one element shown large, a sign or two, a drawing, or what too much and too little of an element look like. */
  | { t: 'teach'; title: string; text: string; /** How old what it says is. */ from?: From; fig?: Fig; el?: Any; signs?: El[]; draw?: 'six' | 'five'; duo?: El; /** An element between its two qualities, one becoming another, or a temperament. */ mix?: El; turn?: (typeof TURNS)[number]; temper?: El; /** One of the three principles; the burning log, or one part of it; all three with a word each; the King, the Queen or their wedding. */ pr?: Prin; burn?: Prin | 'all'; trio?: 'name' | 'part'; royal?: 'sulphur' | 'mercury' | 'wed'; /** A metal beside its planet, or alone; the planets in their ring; the ladder from lead to gold; the cards of some metals. */ mt?: Metal; alone?: boolean; ring?: 'planet' | 'metal' | 'day'; ladder?: boolean; cards?: Metal[]; /** The closed vessel in one colour; all four in a row; a colour with its metal, or with its card. */ egg?: Stage | 'raw'; row?: 'name' | 'latin'; kin?: Stage; face?: Stage; /** An operation at work, with its sign, or with its card; the six together. */ op?: Op; zo?: Op; trump?: Op; six?: boolean; /** One of the seven principles, or all of them round their star; the gate or the hall. */ key?: Key | 'all'; still?: Still }
  /** `pics` says that the answers are pictures alone; `art` is what stands above the question. */
  | { t: 'choice'; ask: string; opts: Opt[]; a: number; why: string; fig?: Fig; quote?: string; sp?: Any; /** The quality it is about, or the principle. */ ql?: Qual; pr?: Prin; /** The metal it is about, or the colour. */ mt?: Metal; st?: Stage; /** The operation. */ op?: Op; /** The one of the seven principles it is about. */ ky?: Key; pics?: boolean; /** A question from before: asked, but not scored. */ free?: true; /** `none` where no picture is wanted, as the four elements stand there otherwise. */ art?: { none: true } | { key: Key } | { sign: El } | { el: Sub } | { m: Metal } | { orb: Metal } | { card: Metal } | { ring: 'planet' } | { st: Stage } | { face: Stage } | { op: Op } | { zo: Op } | { trump: Op } }
  /** Tap a quarter of the wheel, or the place at its centre. */
  | { t: 'tap'; ask: string; ok: El | 'stone'; /** Another quarter that is just as right. */ also?: El; why: string; fig: Fig; sp?: Any; ql?: Qual; pr?: Prin }
  | { t: 'pairs'; ask: string; by: 'name' | 'sign'; pairs: { el: El | Prin | Metal | Stage | Op | Key; r: string }[]; why: string }
  /** Match the metal: the seven planets stand in a ring, and each metal in turn is carried to its own. */
  | { t: 'match'; ask: string; metals: Metal[]; why: string };
export const SCORED = (x: Ex) => x.t !== 'teach' && !(x.t === 'choice' && x.free);
/** What a question is about, by the names it is known under. */
export const subjects = (x: Ex): string[] => (x.t === 'teach' || x.t === 'pairs' || x.t === 'match' ? [] : x.t === 'choice' ? [x.mt && `mt-${x.mt}`, x.st && `st-${x.st}`, x.op && `op-${x.op}`, x.sp && `el-${x.sp}`, x.ql && `ql-${x.ql}`, x.pr && `pr-${x.pr}`, x.ky && `ky-${x.ky}`] : [x.sp && `el-${x.sp}`, x.ql && `ql-${x.ql}`, x.pr && `pr-${x.pr}`]).filter((k): k is string => !!k);
/** The small picture of a lesson: the wheel, a flask or a sign. */
export type Pic = { wheel: Fig } | { flask: Sub } | { sign: El } | { metal: Metal } | { stone: Stage | 'raw' } | { op: Op } | { key: Key } | { still: Still };
export interface Lesson { id: string; title: string; kind: 'lesson' | 'boss'; about: string; /** What it adds to the wheel, in words. */ lights: string; els?: Any[]; pic: Pic; /** How old its teaching is, shown on its first teach step. */ from?: From; /** The same thing said in the language, as a title and a sentence or two. */ words?: [title: string, text: string]; build(r: Rng): Ex[] }
export interface Unit { id: string; name: string; line: string; /** Its colour, and the bright one for its lines. */ hue: [string, string]; /** What was learned, for when it is finished. */ won?: [string, string]; lessons: Lesson[] }

// ---------- the makers ----------
export const shuffle = <T>(list: readonly T[], r: Rng): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** The right answer in among the wrong ones, and where it landed. */
export const mix = (right: Opt, wrong: Opt[], r: Rng) => { const opts = shuffle([right, ...wrong], r); return { opts, a: opts.indexOf(right) }; };
/** A question with one right answer, its choices given as words. */
export const ask = (ask: string, right: string, wrong: string[], why: string, r: Rng, more: Partial<Extract<Ex, { t: 'choice' }>> = {}): Ex => ({ t: 'choice', ask, ...mix({ label: right }, wrong.map((label) => ({ label })), r), why, ...more })
