# Open the Temple, part 2: the live Gate and Hall

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status: waiting for the owner's approval. Nothing here is built.**

**Goal:** Rooms 1 and 2 become real 3D places you walk in, where touching the room is how you learn.

**Architecture:** A small 3D engine in `src/work/live/`, taken from the test Hall, draws one room into the page's existing `.scene`. The lessons, scoring and saved progress from part 1 stay as they are; a lesson step can ask the room to do something. If 3D cannot run, the still pictures from part 1 stay in place.

**Tech Stack:** TypeScript, three.js (already in the app), Vite, vitest, Playwright. Blender (`bpy`) only to make the rooms, never in the app. No new app dependencies, no paid services.

**Spec:** `docs/superpowers/specs/2027-01-01-hermetics-temple-design.md`, sections 4 to 8, 11 and 13. Part 1: `2027-01-01-hermetics-open-the-temple.md` (built, on the branch). Starting point for the 3D: `docs/hermetics/temple/hall-test/`.

## Decided by the owner
- 2 January 2027: the test Hall **ran smoothly** on their phone, so its level of detail is the standard. They gave no number or phone model. The spec asks for 30 pictures a second, so Task 9 measures it on the finished rooms.
- 2 January 2027: Hermetics **does not go live until both rooms are ready**.

## Global Constraints
- Paths are relative to `orrery/`. Before starting: `npx vitest run` shows 43 files and 782 tests passing.
- No tree, no connected map. **No staff and no serpents**, so the statue of Hermes has empty hands: winged hat, winged sandals, Greek cloak.
- "Every room looks as good as the test Hall or better." Neon is thin, sharp and steady.
- 10 MB or less to load each room, counting files it shares. 30 pictures a second or more on the owner's phone for two minutes. Sharpness never below 1.25 times screen size.
- The card never covers the thing being taught.
- Hermes and Thoth never speak. Gender is never tied to men or women.
- Ids, scoring and saved progress do not change. Touch questions are unscored.
- Everything can be done by keyboard, with reduced motion, and in the still version.
- Live room files are **not** in the app's first offline download.
- Learner words: plain, warm, short, no long dashes. Commit by path, no model names, no pull request. Nothing is merged.

## Review Focus
1. The signal drops halfway through loading a room: the still picture stays, and the lesson can be finished (Task 2).
2. The phone takes the 3D away (a call, or another app): the room comes back or becomes stills, and the lesson keeps its place (Task 2).
3. Leaving in the middle of a walk or a lesson, then pressing Back: nothing keeps running, and no press of Back is wasted (Task 3).
4. An app update arrives after a room was kept for offline: the room still opens offline (Task 8).
5. Tapping quickly, or dragging past the thing: one answer is taken, once (Task 3).

## What the learner can touch
| Lesson | Where | What happens |
|---|---|---|
| `h1-1` Thoth | Gate | Bring a flame to Thoth; he lights up from below |
| `h1-2` Hermes | Gate | Bring a flame to Hermes |
| `h1-3` Two become one | Gate | Both shadows appear on the wall, side by side |
| `h1-4` The Emerald Tablet | Gate | The green stone between them lights |
| `h1-5` The Magician | Gate | His card, as today; the room dims behind it |
| `h1-6` The two gods wake | Gate | The two shadows slide into one, and the doors open |
| `h2-1` Mentalism | Hall | Look at a blank wall: a plan draws itself in light, then becomes carving |
| `h2-2` Correspondence | Hall | The stars and the still pool show the same pattern |
| `h2-3` Vibration | Hall | Tap the bronze bowl; sand leaps into patterns |
| `h2-4` Polarity | Hall | Slide along one bar, from red hot to frosted |
| `h2-5` Rhythm | Hall | Push the pendulum |
| `h2-6` Cause and Effect | Hall | Push one stone; the last one lights a lamp |
| `h2-7` Gender | Hall | Bring oil to the flame; light needs both |
| `h2-8` The star complete | Hall | The whole star is lit, and Thoth's eyes open |

In the Hall, each of the first seven lessons lights one point of the floor star and one column. What is lit always comes from finished lessons, so it is right on every visit.

## Files
| File | Job |
|---|---|
| `src/work/live/types.ts` | The shapes below |
| `src/work/live/cues.ts` | Pure: which thing and place each lesson uses; what is lit |
| `src/work/live/quality.ts` | Pure: when to lower sharpness, and when to give up |
| `src/work/live/load.ts` | Fetches a room, with progress and a stop |
| `src/work/live/engine.ts`, `stone.ts` | Camera, walking, touch, frames; the stone and neon |
| `src/work/live/gate.ts`, `hall.ts`, `things.ts` | The two rooms; the Hall's seven things |
| `src/work/live/sound.ts` | Fire, wind, steps, hum |
| `src/work/live/index.ts`, `live.css` | Joins a room to the page |
| `src/work/real.ts` | "What is real here?" words and sources |
| `src/work/main.ts`, `play.ts`, `kit.ts`, `round.ts`, `hermes.ts`, `seven.ts`, `temple.ts`, `temple.css`, `public/sw.js` | Changed |
| `public/temple/live/{shared,gate,hall}/v1/` | The rooms' files |
| `docs/hermetics/temple/live-source/` | How they are made |
| `tests/live.test.ts`, `tests/offline.test.ts`, `scripts/check-live.cjs` | Checks |

---

### Task 1: New pictures of both rooms, for the owner to approve
The approved Gate picture shows Thoth twice, but the design has Thoth **and Hermes**. The approved Hall picture has only the pendulum, not all seven things.

**Files:** Create `docs/hermetics/temple/live-source/` (start from `../source/` and `../hall-test/source/`), and the pictures `docs/hermetics/temple/{gate-2,gate-2-phone,hall-2,hall-2-phone}.webp`.

- [ ] **Step 1:** Sculpt Hermes as a seated stone statue, the same size and quality as Thoth: young, winged hat, winged sandals, cloak on one shoulder, empty hands.
- [ ] **Step 2:** Gate: Thoth left, Hermes right, the Emerald Tablet on a low stand to one side of the path so the door stays clear. The right tower's neon figure becomes a winged sandal. Keep the dusk, towers, obelisks and fires.
- [ ] **Step 3:** Hall: place the seven things so each can be seen from its own standing place without crossing another. Keep the pendulum, star, columns and Thoth where they are.
- [ ] **Step 4:** Render each room at 1600 x 900, and at 390 x 844 from the learner's own eye height with the lesson card drawn in.
- [ ] **Step 5:** Look at each one at full size beside the approved pictures. Fix soft carving, flat gold, and anything that looks like a toy.
- [ ] **Step 6:** Commit, send the four pictures to the owner, and **stop Tasks 4 and 5 until they approve**. Tasks 2 and 3 may go on meanwhile.

### Task 2: The frame that holds a live room
**Files:** Create `types.ts`, `quality.ts`, `load.ts`, `engine.ts`, `stone.ts`, `hall.ts`, `index.ts`, `live.css`, `tests/live.test.ts`. Modify `main.ts`, `temple.ts`, `temple.css`. Copy the test Hall's files, without its copy of three.js, to `public/temple/live/`: `thoth.bin`, `moon.*`, `grain.webp`, `granite.webp` and `signs.webp` in `shared/v1/`, the rest in `hall/v1/`.

**Interfaces — Produces:**
```ts
// types.ts
export type Thing = 'thoth' | 'hermes' | 'shadows' | 'tablet' | 'wall' | 'pool' | 'bowl' | 'bar' | 'pendulum' | 'stones' | 'lamp' | 'star';
export type LiveId = 'gate' | 'hall';
export interface LiveRoom {
  goTo(t: Thing | 'door'): Promise<void>;          // walks, or cuts with reduced motion
  act(t: Thing): Promise<void>;                     // does what touching it does
  light(done: string[]): void;                      // sets what is lit from finished lessons
  onTouch(f: ((t: Thing) => void) | null): void;
  pause(on: boolean): void;
  dispose(): void;                                  // frees everything; safe to call twice
}
// index.ts
export type Why = 'no3d' | 'slow' | 'load' | 'lost';
export function canLive(): boolean;
export const stillsChosen: () => boolean;
export const chooseStills: (on: boolean) => void;   // key 'orrery.temple.stills', this device only
export function openLive(id: LiveId, host: HTMLElement, o: { progress(k: number): void; fell(why: Why): void; signal: AbortSignal }): Promise<LiveRoom | null>;
// quality.ts
export interface Q { dpr: number; reflect: 'full' | 'light'; slow: number; stop: boolean }
export function judge(q: Q, fps: number, seconds: number): Q;
```

- [ ] **Step 1:** Write failing tests for `judge`: `lowers by .25 under 30 and stops at 1.25`; `then makes reflections light`; `stops only after 10 more seconds under 24`; `never changes at 30 or more`; `one slow second is ignored`.
- [ ] **Step 2:** Write failing tests for `load.ts`: a missing file rejects; an abort rejects and later files are not asked for; progress only rises and ends at 1.
- [ ] **Step 3:** Run `npx vitest run tests/live.test.ts`. Expected: FAIL. Write `quality.ts` and `load.ts`. Expected: PASS.
- [ ] **Step 4:** Move the test Hall's drawing, camera, walking and reflection into `engine.ts`, `stone.ts` and `hall.ts`. Leave out its lesson, card and Test info button. Change three.js's tone shader for this renderer only, as other pages share the library. Nothing 3D is imported until a room opens.
- [ ] **Step 5:** Join it to the page. The still picture shows at once. The live room fades in over it when its first frame is ready, with a thin real progress line and no waiting screen. A failed load, no WebGL, `stop` or a lost context calls `fell`: the still stays, with one line, "Showing still pictures on this device." Try once more after a lost context before giving up.
- [ ] **Step 6:** Add **Still pictures** to the Rooms list as an on/off button. It takes effect at once, both ways.
- [ ] **Step 7:** Stop drawing when the tab is hidden, a sheet covers the room, or another room opens. `?speed` in the address shows pictures a second, sharpness and megabytes loaded; nothing else does.
- [ ] **Step 8:** Keyboard: arrows look, Tab reaches each ring by name, Enter walks or touches.
- [ ] **Step 9:** Run `npx vitest run && npm run build && node scripts/check-temple.cjs`. Expected: all pass. Compare the Hall with the test Hall at 390 x 844 and 1440 x 900: no visible difference. Commit.

### Task 3: Lessons inside the live room
**Files:** Create `cues.ts`. Modify `kit.ts`, `play.ts`, `round.ts`, `main.ts`, `hermes.ts`, `seven.ts`, `live.css`, `tests/live.test.ts`, `tests/hermetics.test.ts`.

**Interfaces — Consumes:** `LiveRoom`, `Thing`. **Produces:**
```ts
// kit.ts: added to a teach step, and one new kind of step
do?: Thing;
| { t: 'show'; ask: string; ok: Thing; opts: { thing: Thing; label: string }[]; why: string; free: true }
// cues.ts
export const CUE: Record<string, Thing | null>;      // every h1 and h2 lesson, from the table above
export function lit(done: string[]): { things: Thing[]; points: number; columns: number; eyes: boolean };
// play.ts: PlayOpts gains
room?: LiveRoom | null;
```

- [ ] **Step 1:** Failing tests: `every h1 and h2 lesson has a cue`; `points` is 0 for nothing done, 3 for `h2-1` to `h2-3`, 7 for `h2-1` to `h2-7`; `eyes` only after `h2-8`; `a show step is never scored and never comes back`; `a show step becomes a choice with the same right answer when there is no room`; scored questions in `h1` and `h2` are the same number as before.
- [ ] **Step 2:** Run them. Expected: FAIL. Implement. Expected: PASS.
- [ ] **Step 3:** With a live room, the lesson is a card at the foot (at the side when the phone is turned). A step with no drawing of its own gets the small card. A step with its own drawing, such as the Magician, gets the tall card, and the room dims. Move the camera's view so the thing sits in the clear part above the card.
- [ ] **Step 4:** Opening a lesson walks to its thing. A `do` step waits for the learner to touch it, with a "Do it for me" button that does the same.
- [ ] **Step 5:** Add two touch questions, unscored: at the end of `h1-2`, "Which one is Hermes?" (Thoth, Hermes); at the end of `h2-7`, "Show me Rhythm" (pendulum, bowl, stones). The first touch is the answer; later taps do nothing. The answer is explained in the same way as today.
- [ ] **Step 6:** If the room fails during a lesson, carry on from the same step with the still version.
- [ ] **Step 7:** Run the same three checks as Task 2. Commit.

### Task 4: The finished Hall
**Needs:** the owner's yes to Task 1's pictures.

**Files:** `things.ts`, `hall.ts`, `live-source/`, `public/temple/live/hall/v1/`.

- [ ] **Step 1:** Bake the Hall with its seven things. Keep the floor star. The learner's place at each thing comes from the approved pictures.
- [ ] **Step 2:** Build the six new things, one commit each, as `thing(t: Thing): { act(): Promise<void>; tick(dt: number): void; set(lit: boolean): void }`. Order: bowl, bar, stones, lamp, pool, wall. Each settles within 6 seconds, can be used again, and has a reduced-motion form that goes straight to its end.
- [ ] **Step 3:** Check what each one teaches. The bar has **no line** where cold begins. The bowl's patterns are real ones for a round plate. The pool shows the same stars as the sky above it. The stones fall only when pushed.
- [ ] **Step 4:** `lit()` drives the star, the columns and Thoth's eyes. The eighth column lights with his eyes.
- [ ] **Step 5:** Set the live room beside the approved picture from the same place, and fix what is worse. Files for the room, with shared ones, are 10 MB or less. Commit.

### Task 5: The finished Gate
**Needs:** the owner's yes to Task 1's pictures.

**Files:** `gate.ts`, `live-source/`, `public/temple/live/gate/v1/`.

- [ ] **Step 1:** Bake the Gate at dusk. Reuse Thoth and the stone from `shared/v1/`; Hermes goes in `gate/v1/`.
- [ ] **Step 2:** Four places to stand: the path, Thoth, Hermes, the Tablet. From the path the whole gate is in view on a phone held upright.
- [ ] **Step 3:** The flame is carried by dragging, or by a tap. The shadows are separate shapes on the wall that grow, then slide together over the door in `h1-6`. They end as one outline that could be either god.
- [ ] **Step 4:** After `h1-6` the doors open with the Hall's light behind them, and a ring there leads to Room 2.
- [ ] **Step 5:** Compare with the approved picture and the 10 MB limit as in Task 4. Replace `public/temple/{gate,hall}{,-s}.webp` with the new pictures, so stills and live rooms match. Commit.

### Task 6: Sound
**Files:** `sound.ts`, `src/learn/sfx.ts` (share its audio context only).

- [ ] **Step 1:** Make fire, desert wind, stone footsteps, the pendulum's hum, the bowl's note and falling stones in code, as the app's sounds are. No sound files. Nothing plays before the first touch.
- [ ] **Step 2:** The existing sound button silences all of it at once. It also stops when the page is hidden. Lesson sounds stay clearly louder than the room.
- [ ] **Step 3:** Test that nothing is created while quiet is on. Commit.

### Task 7: "What is real here?"
**Files:** `real.ts`, `temple.ts`, `sources.ts`, `tests/hermetics.test.ts`.

- [ ] **Step 1:** Open and read the sources behind each fact in the spec's rooms 1 and 2. Look first in our Library and for scholarly pages. A fact whose source cannot be opened is left out.
- [ ] **Step 2:** One button in each of the two rooms, **What is real here?**, opens a short card: what real temples had, what we made up, and sources. It works in the still version too.
- [ ] **Step 3:** Both cards say: "The carved signs are real Egyptian signs, arranged for looks. They do not spell anything." This changes only when a printed source shows a real short text, sign by sign.
- [ ] **Step 4:** Test that each card has at least one listed source. Have the facts checked by someone who did not write them. Commit.

### Task 8: Doors, loading early, and offline
**Files:** `public/sw.js`, `main.ts`, `vercel.json`, `tests/offline.test.ts`.

- [ ] **Step 1:** Failing tests: no `temple/live/` file is in the install list; the room cache `orrery-rooms` survives a new app version; when more than three rooms are kept, the one opened longest ago goes, and `shared/` stays.
- [ ] **Step 2:** Keep rooms in `orrery-rooms`. Answer `/temple/live/` from it before the general picture rule. A half-loaded room is never kept as whole. If storage is full, the room still plays.
- [ ] **Step 3:** During the Gate's last lesson, start loading the Hall, unless the phone is set to save data. If it is not ready at the door, the doors open slowly with a real progress line.
- [ ] **Step 4:** Run the tests. Then in a browser: visit both rooms, update the app, go offline, and open both. Commit.

### Task 9: Walk through it, then the owner's phone
**Files:** `scripts/check-live.cjs`.

- [ ] **Step 1:** By machine, at 320 x 568, 390 x 844, 844 x 390 and 1440 x 900: walk to every place, use every thing, answer right and wrong, finish all 14 lessons live. Do it once by keyboard only, once with reduced motion, once with stills. No page errors, no sideways scroll, and no card over its thing.
- [ ] **Step 2:** By machine, each line of Review Focus. Open and close each room 20 times: graphics memory returns to where it began.
- [ ] **Step 3:** Run `npx vitest run`, `npm run build`, `check-temple.cjs` and `check-live.cjs`. All pass.
- [ ] **Step 4:** An independent review of the whole part, then fixes.
- [ ] **Step 5:** Send the owner screenshots and the private preview with `?speed`. Ask for the number after two minutes in each room, and the phone's model. Under 30: lighten that room and test again.
- [ ] **Step 6:** **Stop.** Going live is the owner's decision.

## Not in this part
The other nine rooms, the Weighing, level badges, and Hermetics as a full course on Home: the spec's steps 3 to 5. The older fault where closing a course's first welcome can bring up the "which copy" question touches other courses, so it is its own small fix.
