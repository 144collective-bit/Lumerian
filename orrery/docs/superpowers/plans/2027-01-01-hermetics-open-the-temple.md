# Open the Temple, part 1: the course, the new names and the still rooms

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Alchemy becomes Hermetics: eleven rooms in order, 14 new lessons (Hermes and Thoth, the seven principles), all 38 old lessons kept, everyone's progress safe, every room shown as a still picture.

**Architecture:** The course data stays in `src/work/`. A small pure module, `rooms.ts`, holds the rooms and decides what is open, what comes next and the learner's title. The player is kept and learns to show an unscored question and a trust label. The page's first tab is replaced by one room at a time, with a plain list of rooms.

**Tech Stack:** TypeScript, Vite (multi-page), vitest, Playwright (pre-installed) for the walk-through. No new dependencies.

**Spec:** `docs/superpowers/specs/2027-01-01-hermetics-temple-design.md` (approved). Facts and sources: `docs/hermetics-course-plan.md`.

## What this plan covers
The spec's step 2 has two parts that do not depend on each other. This is the part that needs no 3D. **Part 2** (the live Gate and the live Hall, the frame that holds a 3D room, the "Still pictures" setting, touch-the-room questions, "What is real here?" cards, sound) gets its own plan once the test Hall's speed on the owner's phone is known, because that number sets its limits. This part works alone, on the branch. Whether it goes live before part 2 is the owner's choice.

## Global Constraints
- All paths are relative to `orrery/`. Run commands from there. Before starting: `npm ci`, then `npx vitest run` shows 41 files and 703 tests passing.
- Ids, questions and scoring of the 38 written lessons (`w1` to `w6`) do not change.
- "Nothing new ever closes something already open."
- No tree, staff or connected map. The list of rooms is a list of names; "nothing joins the names".
- Learner-facing words: plain, warm, short; no long dashes (—); nothing to mix or heat at home; the three alchemical principles are the **Three Essentials**.
- Gender is taught as giving and receiving, never tied to men or women.
- Hermes and Thoth never speak.
- Trust labels: **Ancient** (before about 600), **Later** (600 to 1850), **Modern** (after 1850), **Our idea**.
- Never quote *The Illustrated Key to the Tarot* (1918) as Waite.
- Saved progress keeps its shape (`learn.work`). New fields are optional, and older versions ignore them.
- Commit messages carry the session's attribution lines and no model names. Commit by path. No pull request.

## Review Focus
1. Progress saved by an **older version** on another device has none of the new fields, or has ids this version does not know: nothing is lost and nothing crashes (Task 2).
2. Someone partway through opens "Start at the Gate", finishes the two new rooms, then presses Continue: they go on to where they had been, not round in a circle (Task 2).
3. An old bookmark with a part after `#` (`work.html#l=w3-2`, `alchemy.html#lead`), **offline**: it arrives at the right place (Task 7).
4. A link to a lesson that is not open yet: the learner sees that lesson's room, never a blank page (Task 6).
5. A wrong answer to the question "from before": it is explained once, does not come back, and "No mistakes" can still be earned (Task 4).

## Files
| File | Job |
|---|---|
| `src/work/kit.ts` (new) | Lesson types and makers, moved out of `course.ts` so new lesson files can use them |
| `src/work/rooms.ts` (new) | The eleven rooms; what is open, what is next, the title |
| `src/work/sources.ts` (new) | The sources a trust label can name |
| `src/work/keys.ts` (new) | The seven principles: facts and small drawings |
| `src/work/hermes.ts` (new) | Lessons `h1-1` to `h1-6` |
| `src/work/seven.ts` (new) | Lessons `h2-1` to `h2-8` |
| `src/work/temple.ts` (new) | HTML for a room, the list of rooms, the returning note |
| `src/work/temple.css` (new) | Their look |
| `src/work/course.ts`, `play.ts`, `main.ts`, `state.ts`, `work.css` | Changed |
| `hermetics.html`, `hermetics-temple.html` (new); `alchemy.html`, `work.html` | The pages; the old two only send people on |
| `public/temple/` (new) | Still pictures |
| `tests/rooms.test.ts`, `tests/hermetics.test.ts` (new); `tests/work.test.ts`, `tests/offline.test.ts`, `tests/quantum.test.ts` | Tests |
| `scripts/check-temple.cjs` (new) | The walk-through in a real browser |

---

### Task 1: A kit for lessons
**Files:** Create `src/work/kit.ts`. Modify `src/work/course.ts`.

**Interfaces — Produces** (all from `kit.ts`, and still exported from `course.ts`): types `Rng`, `Opt`, `Ex`, `Pic`, `Lesson`, `Unit`; `shuffle`, `SCORED`; and
`ask(ask: string, right: string, wrong: string[], why: string, r: Rng, more?: Partial<Extract<Ex,{t:'choice'}>>): Ex`, which is today's `make.ask`.

- [ ] **Step 1:** Move those out of `course.ts` unchanged, with the private helper `mix`. In `course.ts`, import them, set `make.ask = ask`, and re-export them. `kit.ts` must not import `course.ts`.
- [ ] **Step 2:** Run `npx vitest run tests/work.test.ts && npx tsc --noEmit`. Expected: all pass, with no test edited.
- [ ] **Step 3:** Commit: `Hermetics: lesson kit in its own file`.

### Task 2: Rooms, and what opens what
**Files:** Create `src/work/rooms.ts`, `tests/rooms.test.ts`. Modify `src/learn/state.ts` (type only), `src/work/course.ts`, `src/work/state.ts`, `src/work/main.ts`, `src/deck/elements.ts`, `tests/work.test.ts`.

**Interfaces — Produces:**
```ts
// learn/state.ts
export interface WorkState extends TreeState { at?: string; open?: string[]; rooms?: string[]; told?: boolean }
// LearnState.work?: WorkState;  workOf(l): WorkState
// work/rooms.ts
export type Level = 'Neophyte' | 'Adept' | 'Master';
export interface Room { n: number; id: string; name: string; level: Level; line: string; chapters: string[]; still: 'gate' | 'hall' | 'wall' }
export const ROOMS: Room[];                                   // eleven
export const roomOf: (lessonId: string) => Room | undefined;
export const opens: (id: string, s: Pick<WorkState,'done'|'open'>) => boolean;
export const nextFor: (s: Pick<WorkState,'done'|'open'|'at'>) => Lesson | null;
export function carry(s: WorkState): boolean;                 // true when it changed s
export const levelOfWork: (done: Record<string, unknown>) => Level;
export const isReturning: (s: WorkState) => boolean;
```

Rooms, in order (id, name, chapters, still):
`gate` The Gate `h1` gate · `hall` The Hall of Seven Principles `h2` hall · `court` The Court of Elements `w1 w2` · `fire` The Fire Room `w3` · `treasury` The Treasury `w4` · `black` The Black Chamber `w5` · `below` The Workshop Below `h7` · `star` The Star Ceiling `w6 w7` · `vault` The Hidden Vault `h9` · `pillars` The Two Pillars `h10` · `roof` The Roof at Sunrise `h11`. All not marked use `wall`. Rooms 1 to 5 Neophyte, 6 and 7 Adept, 8 to 11 Master.

`UNITS` becomes, in this order: `h1 h2 w1 w2 w3 w4 i1 w5 h7 i2 w6 w7 h9 h10 h11`. `w8`, `w9`, `w10` are deleted. Unwritten ones keep `lessons: []`. `h1` and `h2` are empty until Task 5. Names for the new ones: Hermes and Thoth; The seven principles; The Weighing; The seven stages; The Seed in the Dark; The Rosicrucians; The Golden Dawn; Your own Great Work.

Rules:
- `opens`: done, or in `s.open`, or the lesson before it in `LESSONS` is done, or it is the first lesson. Empty chapters hold no lessons, so they are skipped by themselves. An unknown id is never open.
- `nextFor`: start from `s.at` if it is a known, finished lesson, else from the finished lesson furthest along. Return the first lesson after it that is open and not done; failing that, the first lesson of all that is open and not done; failing that, `null`.
- `carry`: the chapters known before are `s.rooms`, or `['w1','w2','w3','w4','w5','w6']` when `s.rooms` is missing and the learner has finished anything or has `asked`, or none. Any lesson that was open under the old list (same rule, old list only) and is not open now goes into `s.open`. Then `s.rooms` = the ids of every chapter that has lessons.
- `levelOfWork`: `i2-1` done is Master, else `i1-1` done is Adept, else Neophyte.
- `isReturning`: not `told`, `h1-1` not done, and some finished id starts with `w`.

- [ ] **Step 1: Write `tests/rooms.test.ts`.** Until Task 5 exists, tests that need `h1` and `h2` lessons go in Task 5. Here:
```ts
const done = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { n: 1, best: 1 }]));
const w = (n: number) => LESSONS.filter((l) => l.id.startsWith('w')).slice(0, n).map((l) => l.id);
it('has eleven rooms, and every chapter of lessons has one', () => {
  expect(ROOMS.map((r) => r.n)).toEqual([1,2,3,4,5,6,7,8,9,10,11]);
  for (const l of LESSONS) expect(roomOf(l.id), l.id).toBeTruthy();
  expect(JSON.stringify(ROOMS)).not.toMatch(/—/);
});
it('keeps the order of the chapters', () => expect(UNITS.map((u) => u.id)).toEqual(['h1','h2','w1','w2','w3','w4','i1','w5','h7','i2','w6','w7','h9','h10','h11']));
it('opens the next room past one that is not written yet', () => {
  expect(opens('w5-1', { done: done('w4-6') })).toBe(true); expect(opens('w6-1', { done: done('w5-6') })).toBe(true);
  expect(opens('w6-2', { done: {} })).toBe(false); expect(opens('nope', { done: {}, open: ['nope'] })).toBe(false);
});
it('keeps what was open, for every length of old progress', () => {
  for (let n = 1; n <= 38; n++) { const s = { xp: 9, done: done(...w(n)), known: {}, units: [] } as WorkState, had = w(Math.min(38, n + 1)); carry(s);
    for (const id of had) expect(opens(id, s), `${n}: ${id}`).toBe(true); expect(carry(s)).toBe(false); }
});
it('goes on from where the learner last was, and ignores ids it does not know', () => {
  const s = { done: done(...w(9), 'x9-9'), at: 'x9-9', open: ['x1-1'] }; expect(nextFor(s)!.id).toBe(w(10)[9]);
});
it('gives titles for the two tests alone', () => {
  expect(levelOfWork(done(...w(38)))).toBe('Neophyte'); expect(levelOfWork(done('i1-1'))).toBe('Adept'); expect(levelOfWork(done('i1-1', 'i2-1'))).toBe('Master');
});
```
- [ ] **Step 2:** Run `npx vitest run tests/rooms.test.ts`. Expected: fails, no `rooms.ts`.
- [ ] **Step 3:** Write `rooms.ts`; change `UNITS`; delete `isOpen` and `nextLesson` from `course.ts` and use `opens` and `nextFor` in `main.ts` and `elements.ts`. In `finishWork`, set `s.at = r.id` when `r.id` is not null. Call `carry` once when the temple page loads, saving through `keepWork` only when it returns true.
  `unitFlask(i, …)` in `vessels.ts` picks its drawing by position, so give it the unit's id instead: every `w` chapter keeps the flask it has now, and new chapters use the plain one.
- [ ] **Step 4:** In `tests/work.test.ts`, replace the index lookups (`UNITS[0]`) with a lookup by id (`unit('w1')`), the count of ten units with the order above, and `isOpen`/`nextLesson` with the new names. Remove no assertion about a lesson's content.
- [ ] **Step 5:** Run `npx vitest run && npx tsc --noEmit`. Expected: all pass.
- [ ] **Step 6:** Commit: `Hermetics: rooms, and rules that never close an open lesson`.

### Task 3: Trust labels and sources
**Files:** Create `src/work/sources.ts`, `tests/hermetics.test.ts`. Modify `kit.ts`, `course.ts`, `play.ts`, `work.css`.

**Interfaces — Produces:**
```ts
export type Era = 'ancient' | 'later' | 'modern' | 'ours';
export interface From { era: Era; note: string; src?: SourceId }     // src may be missing only for 'ours'
export const ERA: Record<Era, string>;                               // 'Ancient','Later','Modern','Our idea'
export const SOURCES: Record<SourceId, { title: string; url?: string }>;
// kit.ts: Ex 'teach' gains from?: From;  Lesson gains from?: From
```
`SourceId` and its titles and links are copied from the numbered list in `docs/hermetics-course-plan.md`, for the numbers used in this plan only: 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 18, 21, 25, 26, 30, 31, plus two Library books with no number: `hymns` (*The Homeric Hymns*, Andrew Lang) and `dead` (*The Book of the Dead*, E. A. Wallis Budge). Library books have no link, and say "In the Library".

One label for each old lesson (`Lesson.from`), from the plan's table: `w1` and `w2` Ancient [8], except `w1-1` Later [21] and `w1-6` Later [9]; `w3` Later [10]; `w4` Ancient [11]; `w5` Later [12]; `w6` Later [15]. `note` is one sentence on what is old and what is not. Every `w4` note says that the list of metals was not always the same; every `w5` note says that the tarot cards beside the colours are our idea; every `w6` note says the signs are from 1758 and the in-a-person meanings are modern.

- [ ] **Step 1: Write the tests:** every `w` lesson has `from`; every `from` with an era other than `ours` has a `src` in `SOURCES`; `note` is 20 to 220 characters with no long dash; the exact era for each chapter as above.
- [ ] **Step 2:** Run `npx vitest run tests/hermetics.test.ts`. Expected: fails.
- [ ] **Step 3:** Write `sources.ts` and the labels. In `play.ts`, a teach step with `from` shows `<button class="k-era era-ancient" aria-expanded="false">Ancient</button>` under its words; a lesson with `from` shows its label on its first teach step. Pressing it opens the note and source in place, and pressing again closes it. Each era has its own shape before the word (filled circle, half circle, ring, star), so colour is never the only sign.
- [ ] **Step 4:** Run `npx vitest run && npx tsc --noEmit`. Expected: all pass.
- [ ] **Step 5:** Commit: `Hermetics: say how old each teaching is`.

### Task 4: The question from before, and saying it in the language
**Files:** Create `src/work/round.ts`. Modify `kit.ts`, `play.ts`, `main.ts`, `course.ts`. Test: `tests/hermetics.test.ts`.

**Interfaces — Produces:**
```ts
// kit.ts: Ex 'choice' gains free?: true;  SCORED = (x) => x.t !== 'teach' && !(x.t === 'choice' && x.free)
// kit.ts: Lesson gains words?: [title: string, text: string]
export function roundFor(x: Lesson, s: Pick<WorkState,'done'|'known'>, r: Rng): Ex[];   // round.ts
```
- `roundFor` returns `x.build(r)`, with a question from before put first, and the `words` step put just before the last step.
- **From before:** not in a `boss` lesson, nor in Room 1. Take a `choice` from the last lesson (the challenge) of a finished chapter in an **earlier room**, because those questions stand alone. Prefer the one whose subject is weakest in `s.known`. Never one whose `ask` and `quote` are both in today's lesson. None found: leave it out. It carries `free: true`.
- **In the language:** only when `h2-8` is done. Shown as a teach step with `from: { era: 'ours' }`.
- In `play.ts`, a `free` question has a small line above it, "From before". It is not counted in `right`, `of` or the run, and it does not come back. It still updates `known`.

Words, `w5-1` to `w5-5` and `w6-1` to `w6-6`. The builder words each in one or two short sentences, using only these links:

| Lesson | In the language |
|---|---|
| `w5-1` | Cause and Effect: the colours come in order, and each one makes the next possible |
| `w5-2` Black | Earth and lead: the heaviest end of the scale. Rhythm: the low point of a swing, and a swing turns |
| `w5-3` White | Water and silver: washing clean |
| `w5-4` Yellow | Polarity: a step along one scale, between white and red |
| `w5-5` Red | Fire and gold: the other end of the same scale |
| `w6-1` Calcination | Fire drives off what can burn; Salt, the ash, is what stays |
| `w6-2` Congelation | Water loses its heat and turns solid: Polarity, one scale |
| `w6-3` Fixation | Mercury, which flies off, is held by Salt, which stays |
| `w6-4` Dissolution | Dry becomes wet: change one quality, and the thing changes |
| `w6-5` Digestion | Gentle Fire and time: a small cause, kept up, has a large effect |
| `w6-6` Distillation | Rhythm: up as vapour, down as drops, again and again |

- [ ] **Step 1: Write the tests**, each over 40 seeds: a `w3-2` round with `w1`, `w2` and `w3-1` done starts with a `free` choice; `w3-6`, `h1-2` and a learner with nothing finished in an earlier room get none; the count of `SCORED` steps equals that of `build` alone; the `words` step is absent without `h2-8` and last but one with it; no `w5` words match the existing ban on birds and "in a person".
- [ ] **Step 2:** Run `npx vitest run tests/hermetics.test.ts`. Expected: fails.
- [ ] **Step 3:** Write `round.ts`, the words, and the change in `play.ts`. `openTable` in `main.ts` calls `roundFor` in place of `build`.
- [ ] **Step 4:** Run `npx vitest run && npx tsc --noEmit`. Expected: all pass.
- [ ] **Step 5:** Commit: `Hermetics: a question from before, and the Work in its own language`.

### Task 5: The fourteen new lessons, and mended words in the old ones
**Files:** Create `src/work/keys.ts`, `src/work/hermes.ts`, `src/work/seven.ts`. Modify `course.ts`, `facts.ts`, `play.ts`, `src/learn/state.ts`. Tests: `hermetics.test.ts`, `rooms.test.ts`, `work.test.ts`.

**Interfaces — Produces:**
```ts
export type Key = 'mentalism'|'correspondence'|'vibration'|'polarity'|'rhythm'|'cause'|'gender';
export const KEYS: Key[];                                                            // in that order
export const KEY: Record<Key, { name: string; says: string; does: string; scenes: string[] }>;   // three scenes or more each
export const keySvg: (k: Key, lit?: boolean) => string;
export const keysMet: (done: Record<string, unknown>) => Key[];
export const H1: Lesson[]; export const H2: Lesson[];
// kit.ts: teach gains key?: Key | 'all' and still?: 'gate' | 'hall';  choice gains ky?: Key;  Pic gains { key: Key } | { still: 'gate' | 'hall' }
```
Known things are kept as `ky-<key>`. Keys are met in `h2-1` (mentalism) to `h2-7` (gender). `says` is the book's own line, exactly: "THE ALL is MIND; The Universe is Mental." · "As above, so below; as below, so above." · "Nothing rests; everything moves; everything vibrates." · "Everything is Dual; everything has poles" · "Everything flows, out and in; everything has its tides" · "Every Cause has its Effect; every Effect has its Cause" · "Gender is in everything". `does`: First a thought, then a thing · Small things mirror great ones · Nothing is ever quite still · Opposites are two ends of one scale · What swings one way swings back · Nothing happens without a reason · One side gives, one receives, and both are needed. `keySvg` draws, in thin line: a dot inside an eye; two mirrored triangles; three ripples; a bar with two ends; a pendulum; three falling stones; a flame above a bowl.

**Each lesson** has 10 to 17 steps and mixes teaching with questions as `w1` does. A thing is taught before it is asked about. Every teach step has `from`. `h1-6` and `h2-8` are `boss`. The builder words them from these facts, and **reads the named Library chapter first**.

| Lesson | Teaches | Label and source |
|---|---|---|
| `h1-1` Thoth, who knows the words | Egyptian god of writing and reckoning, shown with the head of an ibis; he records the weighing of the heart. Story: the child Horus is stung by a scorpion, and Thoth's words of power bring him back | Ancient [31, `dead`] |
| `h1-2` Hermes, the messenger | The gods' messenger, with a golden wand. Story: on his first day he finds a tortoise and makes the first lyre from its shell, and takes Apollo's cattle; the lyre makes peace between them | Ancient [`hymns`, 26] |
| `h1-3` Two become one | Greeks in Egypt saw their Hermes in Thoth and named them together; "thrice great", Trismegistus, a figure of legend credited with many books | Ancient [2] |
| `h1-4` The Emerald Tablet | A short text said to be by Hermes. Its oldest known copies are Arabic, about the year 800; an older Greek one is argued for, not proven. Its line: "That which is beneath is like that which is above", first as one picture, then as an idea | Later [3, 4] |
| `h1-5` His card, the Magician | Mercury is the Roman name for Hermes, his planet, and quicksilver. The Golden Dawn matched the Magician with Mercury. In the picture one hand points up and one down; that this shows the Tablet's line is a common reading, and ours here | Modern [18, 25] for the match; Our idea for the last |
| `h1-6` The two gods wake | Challenge on all of the above | |
| `h2-1` Seven keys | They come together from *The Kybalion*, 1908. It calls them ancient; scholars find a modern book, and a useful one. Then **Mentalism**: a house is a drawing before it is a house | Modern [5, 6, 7] |
| `h2-2` Correspondence | A map and a land; a river and the veins of a leaf. The first half of its line is close to the Tablet's | Modern [5]; Later [4] for the Tablet |
| `h2-3` Vibration | A plucked string; warmth is movement too small to see | Modern [5] |
| `h2-4` Polarity | Hot and cold on one thermometer: no mark where cold begins | Modern [5] |
| `h2-5` Rhythm | The pendulum; tides; breath | Modern [5] |
| `h2-6` Cause and Effect | A row of stones, each pushing the next; "chance" is a cause not yet seen | Modern [5] |
| `h2-7` Gender | The book's word for a giving side and a receiving side in everything, and it says this is wider than sex. Lamp and oil; seed and soil; speaking and listening | Modern [5] |
| `h2-8` The star complete | Challenge: seven scenes, which principle? and one pairs step | |

**Old words to mend:**
- `w1-1`: "Your wheel" says what comes next in the new order and no longer calls the wheel the learner's map.
- `w1-6` and the `w1` line: after Aristotle, one new teach step, **Later writers**: "Later writers saw it another way. For them the fifth was in the other four, and joined them." (Later [9]), before the first question that relies on it. Its questions stay.
- "Three principles" becomes "Three Essentials" in every string a learner sees under `src/work/`. Names in the code stay. The guide's articles are left alone.

- [ ] **Step 1: Write the tests.** (a) `h1` has 6 lessons and `h2` has 8, `LESSONS` has 52, and `WORK_LESSONS` is 52. (b) Over 60 seeds for each new lesson: 10 to 17 steps; every teach has `from`; no long dash; no repeated question; each choice has one right answer and no two the same; a `ky` question only after its key is taught. (c) `JSON.stringify` of `h2-7` and of every `h2` Gender scene never matches `/\b(man|men|woman|women|male|female|masculine|feminine|boy|girl)\b/i`. (d) No text in `src/work` lessons, `UNITS` or `FACTS` matches `/three principles/i`. (e) `opens('h1-1', { done: {} })` is true and `opens('w1-1', { done: {} })` is false. (f) With old progress of nine lessons after `carry`, `nextFor` gives `w2-3`; with `h1-6` then finished and `at: 'h1-6'`, it gives `h2-1`; with all of `h1` and `h2` done and `at: 'h2-8'`, it gives `w2-3`. (g) After all 38 old lessons, `nextFor` is `h1-1`.
- [ ] **Step 2:** Run `npx vitest run tests/hermetics.test.ts tests/rooms.test.ts`. Expected: fails.
- [ ] **Step 3:** Write `keys.ts` and the lessons, and draw `key` and `still` in `play.ts`. Mend the old words. Update the one test in `work.test.ts` that describes `w1-6`, if it breaks, without loosening it.
- [ ] **Step 4:** Practice: `canPractise` is true once `w1-3` **or** `h2-8` is done. With `w1-3` not done, a round is eight questions on the keys met. With both, two of the eight are on the keys, the weakest first. Test both, and that an older learner without `h2` gets none.
- [ ] **Step 5:** Run `npx vitest run && npx tsc --noEmit`. Expected: all pass.
- [ ] **Step 6:** Commit: `Hermetics: Hermes and Thoth, and the seven principles`.

### Task 6: The temple page
**Files:** Create `src/work/temple.ts`, `src/work/temple.css`, `public/temple/{gate,hall,wall}{,-s}.webp`. Modify `src/work/main.ts`, `src/work/state.ts`, `src/learn/ranks.ts`, `work.html`, `public/sw.js`, `vercel.json`. Tests: `hermetics.test.ts`, `work.test.ts`, `offline.test.ts`.

**Interfaces — Produces:**
```ts
export const roomHtml: (room: Room, l: LearnState) => string;
export const roomListHtml: (l: LearnState, here: string) => string;
export const noteHtml: (s: WorkState) => string;
```
- **Pictures:** `gate` and `hall` from `docs/hermetics/temple/*.webp`. `wall` is a plain stretch of the same CC0 stone with one lamp's light and no carving, made from the files in `docs/hermetics/temple/source/`. Each 1600 x 900, and `-s` 800 x 450; 250 KB and 80 KB at most. The three `-s` files go in the worker's install list, `temple` in its `immutable` pattern, `/temple/` in `vercel.json` with the same header as `/tarot/`, and `CACHE` goes up by one.
- **A room:** the still fills the top of the screen. Under it: level and number ("Neophyte · Room 1 of 11"), name, one line, then its lessons as a plain list with a tick, an arrow for the next one, or a lock with "Finish … first". A chapter's name is a small heading when a room has two. The button is **Begin** or **Continue**. At the end, **Through the next door**. An unwritten room is not enterable. The beam between lessons (`trailHtml`) and the course map wheel are removed.
- **Top bar:** back to Hermetics, the title, the flame, sound, and one button, **Rooms**. It opens a sheet: eleven names under three level headings with a tick, "Here", or "Not built yet"; below them Practice, **Language** (today's Elements tab, with a new group, The seven principles, first) and Rewards. Level headings note what is still needed for a test only once that test exists.
- **Addresses:** `#work` is the room you are in; `#r=<room id>` a room; `#practice`, `#elements`, `#rewards` and `#l=<id>` as before. `#l=` for a lesson not open goes to `#r=` its room. Anything unknown goes to `#work`.
- **Titles:** `workRank` and `WORK_RANKS` are removed; the title is `levelOfWork(done)`. Lines: Neophyte "You are learning the language." Adept "You can read the Work." Master "You have come up into the light." The level-up screen still shows a new level number, and a new title only when the title changes. Rewards shows the three titles; a finished chapter's reward reads "Earned", since numbers have moved. `Course` in `learn/state.ts` gains `named?: (n: number) => string`, so a finished chapter's reward line reads "The four elements finished" here and is unchanged in the other courses.
- **What grew brighter:** the list on the reward screen names and draws `ky-` things as it does the others.
- **Returning note**, when `isReturning`: "The Work has become a temple. Your finished lessons are safe. Two new rooms now come first." Buttons **Start at the Gate** (`#l=h1-1`) and **Carry on where I was** (`#l=` + `nextFor`), the second left out when all 38 are done. Any answer, or closing it, sets `told`.
- **Welcome**, for someone new: title "Hermetics"; "Alchemy, told by Hermes. Walk into an old temple, learn its language room by room, and use it to understand the Great Work." Then the line about nothing to mix or heat at home. Button **Enter**.
- During a lesson the room's still, darkened, lies behind the card.

- [ ] **Step 1: Write the tests:** `roomHtml` for each written room holds a `data-lesson` for each of its lessons and no `k-way`; `roomListHtml` has eleven names, no `<svg` line between them and no `<path`; the note for 10 lessons done has both buttons, for 38 only the first, and is empty for a new learner and once `told`; titles as in Task 2; `public/temple` files exist, within size, and the three small ones are in `sw.js`.
- [ ] **Step 2:** Run `npx vitest run tests/hermetics.test.ts tests/offline.test.ts`. Expected: fails.
- [ ] **Step 3:** Build it. Keep `work.test.ts`'s rules on gold and on reduced motion, adding `temple.css` to the files they read. Emerald is the accent for Neophyte, violet for Adept, gold for Master; the "no gold but the metal" test is narrowed to allow the Master accent alone.
- [ ] **Step 4:** Run `npx vitest run && npm run build`. Expected: all pass.
- [ ] **Step 5:** Commit: `Hermetics: one room at a time, in place of the map`.

### Task 7: New names, and old links that still work
**Files:** Create `hermetics.html` (from `alchemy.html`) and `hermetics-temple.html` (from `work.html`). Modify `alchemy.html`, `work.html`, `vite.config.ts`, `public/sw.js`, `src/pages.ts`, `src/grand.ts`, `src/home.ts`, `src/onboard.ts`, `src/soon/soon.ts`, `src/quantum/content.ts`, `src/deck/astrology.ts`, `src/deck/elements.ts`, `src/learn/state.ts`. Tests: `hermetics.test.ts`, `work.test.ts`, `quantum.test.ts`.

- `alchemy.html` and `work.html` become small pages with no app code: `<title>`, a `noindex` tag, a plain link, and one inline script, `location.replace('<new page>' + location.search + location.hash)`. Both stay in `vite.config.ts` and in `PAGES`.
- Every link in `src/` and the pages goes to the new names. `#p=alchemy…` links into the guide are left alone.
- Menu: "Hermetics", line "Alchemy, told by Hermes". Home's door and the page front say Hermetics. Quests say "Finish a new Hermetics lesson". The guide book and the "Alchemy" headings on planet pages stay. Both new pages have "alchemy" in their description.
- **Front page**, top to bottom: the Gate still across the page; "Hermetics"; "Alchemy, told by Hermes"; **Enter**, or **Continue** with the title, next lesson and count; then reading that is never locked: a new row **The seven principles** (seven tiles from `KEY`; one opens its words, a scene and its Modern label in place, at `#mentalism` and so on), then today's elements, Essentials, metals and stages.

- [ ] **Step 1: Write the tests:** the two old pages contain the exact `location.replace` line and a plain link; `grep` finds no `alchemy.html` or `work.html` in `src/` or in any other page; both new pages are in `vite.config.ts` and `PAGES`; the menu has Hermetics; both descriptions match `/alchemy/i`; no key's id equals an id already used on that page; the front page has seven principle tiles. Change `quantum.test.ts`'s allowed link from `alchemy` to `hermetics`, and `work.test.ts`'s page names.
- [ ] **Step 2:** Run `npx vitest run`. Expected: these fail.
- [ ] **Step 3:** Make the changes, and raise `CACHE`.
- [ ] **Step 4:** Run `npx vitest run && npm run build`. Expected: all pass.
- [ ] **Step 5:** Commit: `Alchemy becomes Hermetics, and every old link still arrives`.

### Task 8: Walk through it
**Files:** Create `scripts/check-temple.cjs`. Modify `docs/hermetics-course-plan.md` where a fact was settled while writing.

The script drives the built app (`npm run build && npx vite preview --port 4179`) in Chromium, and ends with an error if any check fails. To finish in about a minute, it runs its cases side by side, and it stops only the server it started.

- [ ] **Step 1:** Write it, with these cases:
  1. New learner, 390 x 844: Hermetics, Enter, welcome, all of `h1-1` with one wrong answer, the reward, back in the Gate with a tick. Reload: Continue gives `h1-2`.
  2. Returning learner with nine lessons: the note, **Start at the Gate**, leave, Continue gives `w2-3`; `learn.xp` and all nine records are unchanged.
  3. Returning with all 38: one button. Every old lesson opens.
  4. `work.html#l=w3-2` and `alchemy.html#lead`, online, and then offline once the worker is ready.
  5. `#l=w5-3` for a new learner shows the Black Chamber.
  6. A question from before, answered wrong, and then a clean lesson: "No mistakes" is paid.
  7. 320 x 568, 844 x 390 and 1440 x 900: nothing scrolls sideways, and no button is under 44 px on a phone.
  8. Keyboard only through `h2-1`; and the same with reduced motion.
  9. No error in the console in any case.
- [ ] **Step 2:** Run `node scripts/check-temple.cjs`. Expected: nine lines, each `ok`.
- [ ] **Step 3:** Look at screenshots of the front page, the Gate, the Hall, the Court, the room list, a lesson and its label open, at phone and desktop size. Fix what is cramped, cut off or hard to read.
- [ ] **Step 4:** Read the 14 new lessons once against their sources, line by line. Correct the lesson, not the source.
- [ ] **Step 5:** Run `npx vitest run && npm run build && node scripts/check-temple.cjs`. Expected: all pass.
- [ ] **Step 6:** Commit: `Hermetics: a walk-through of the temple in a real browser`, and push the branch. Show the owner the screenshots. Nothing is merged or released without their word.

## Spec points left for part 2 or later
Live rooms, the "Still pictures" setting, touch-the-room questions, "What is real here?" cards and sound: part 2. The Weighing, and Hermetics as a full course on Home and the profile: the spec's step 3. Badges for levels: with the tests that earn them.
