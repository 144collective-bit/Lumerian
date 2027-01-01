# Hermetics: the design

Status: **set aside by the owner on 1 January 2027, before approval. Do not build.** Replaced by `2027-01-01-hermetics-temple-design.md`: a realistic 3D journey through an Egyptian temple. The course order, trust labels and sources may be reused; the staff path and its layout are not.

Facts, corrections and references: `orrery/docs/hermetics-course-plan.md` ("the plan"). Numbers in [brackets] are its references. Books: `orrery/docs/hermetics-reading-list.md`. Mock-ups: `orrery/docs/hermetics/` (`path.webp`, `lesson.webp`, `tablet.webp`).

Items marked **(my call)** were chosen by the writer, not by the owner.

## 1. What this is, and why
The Alchemy section becomes **Hermetics**. It is still alchemy, but told as one journey with Hermes/Thoth, in three levels: **Neophyte, Adept, Master**. It takes a beginner from nothing to reading the whole Work and applying it to their own life.

Lumerian exists to connect these subjects simply. So the course teaches a small **language** first (the seven principles, the five elements, the Three Essentials, the seven metals). The learner then uses that language to understand the harder things (the four stages, the seven stages, and beyond).

**It works if** a finished Neophyte can look at ice melting and say what is happening in the language, and a finished Master can explain every part of the Tablet picture.

### Goals
- One clear path, each topic taught whole in one place.
- Every link to tarot, astrology or daily life is clear from one short sentence.
- Every teaching shows how old it is and where it comes from.
- No learner loses a finished lesson, XP or a saved link.

### Not in this work
- A journal or any typed text from the learner (idea F, left for later).
- Kabbalah inside the lessons. Unit 10 has one link to the Kabbalah page.
- The library books shown in the app, except *The Kybalion* and the Emerald Tablet, as a later step (section 11).
- Changes to the other courses.

### It fails if
- Topics are scattered over several units.
- A tarot card is shown with no plain reason.
- A modern idea, or ours, is passed off as ancient.
- It feels like a textbook.

## 2. Approaches considered
| Approach | For | Against |
|---|---|---|
| A. Temple: climb through rooms | Strong sense of place | Alchemy and Hermes become decoration |
| **B. Serpents: climb Hermes' staff (the owner's choice)** | It is Hermes' own emblem; two serpents give two fixed kinds of link | The side spaces needed a clear job (now settled, section 4) |
| C. Tablet: uncover a stone line by line | Very Hermetic | Reads as a list, hard to see progress |

The best part of C returns as the Tablet picture (section 5).

For the build, three ways were weighed **(my call: the first)**:
1. **Grow the existing course ("The Work", `src/work`).** Keeps saved progress, 38 tested lessons, the player, practice and quests. Needs re-ordering and new pages.
2. A new course beside it. Cleaner code, but two alchemy courses and lost progress.
3. A new engine for all courses. Out of scale.

## 3. The course
A **unit** is one stop on the staff. A **chapter** is one block of lessons in the code (today's `Unit` type), with its own ending and reward. Most units have one chapter. Units 3 and 8 have two, so that existing lessons keep their ids.

| Level | Unit | Chapters (lesson id prefix) | State |
|---|---|---|---|
| Neophyte | 1. Hermes and Thoth | `h1` | new |
| | 2. The seven principles | `h2` | new |
| | 3. The five elements | `w1`, `w2` | written |
| | 4. The Three Essentials | `w3` | written |
| | 5. The seven metals | `w4` | written |
| | *First reading* | `i1` | new |
| Adept | 6. The four stages | `w5` | written |
| | 7. The seven stages and VITRIOL | `h7` | new |
| | *Second reading* | `i2` | new |
| Master | 8. The twelve operations | `w6` written, `w7` new | half written |
| | 9. The Rosicrucians | `h9` | new |
| | 10. The Golden Dawn | `h10` | new |
| | 11. Your own Great Work | `h11` | new |
| | *Last reading* | `i3` | new |

The unwritten chapters `w8`, `w9` and `w10` are removed. They have no lessons, so nobody has progress in them. "Alchemy in the tarot" is taught in unit 10; "Alchemy in the sky" in units 5, 8 and 11; "The Great Work" is unit 11.

Lessons open in order. Level names are not locks: a unit opens when the one before it is done.

### Lessons in the new chapters
Each is about 3 minutes, like today's: 10 to 17 steps mixing teaching and questions. The last is a challenge. Titles may change; the topics may not without asking.

**h1 Hermes and Thoth.** Story first: Thoth, the Egyptian god of writing and healing, and Hermes, the Greek messenger, come to be seen as one.
1. Thoth, who knows the words (the scribe; the legend of Horus brought back from a scorpion's sting through Thoth [31])
2. Hermes, the messenger (the lyre, and the staff Apollo gives him [26])
3. Two become one (Greeks in Egypt name them together; "thrice great" [2])
4. The Emerald Tablet (its legend, its real age, and "that which is beneath is like that which is above" [3, 4])
5. His card, the Magician (the app's own table gives the card to Mercury, which is Hermes' planet)
6. Challenge

**h2 The seven principles.** All seven, together, each with one everyday picture.
1. Seven keys, and where they come from (*The Kybalion*, 1908; modern, and why it is still useful [5-7]); Mentalism
2. Correspondence (as above, so below; a small thing showing a big one)
3. Vibration (nothing rests)
4. Polarity (hot and cold are one scale; the book's own example [5])
5. Rhythm (the pendulum; the book's own picture [5])
6. Cause and Effect
7. Gender (the book says this is not the same as sex: it means a giving side and a receiving side in everything. Lessons say "giving" and "receiving" and never tie them to men or women)
8. Challenge: seven scenes, which principle?

**i1 First reading.** Scene: ice in a pan melts, steams, and frosts on a cold window.

**h7 The seven stages and VITRIOL.**
1. A door with a motto: VITRIOL, "Visit the inside of the earth; by setting things right you will find the hidden stone"
2. Calcination and Dissolution
3. Separation and Conjunction
4. Fermentation
5. Distillation and Coagulation
6. Four below, three above, and how the four colours lie over the seven (Hauck's scheme [13, 29])
7. Challenge

**i2 Second reading.** Scene: a seed goes into dark earth, splits, rots its coat, roots, and comes up green. It is a picture of the motto.

**w7 The last six operations.** Sublimation, Separation, Ceration, Fermentation, Multiplication, Projection (Libra to Pisces), one each and then a challenge, built exactly as `w6` is. Lesson `w7-1` opens by saying that the seven and the twelve are two different maps, made by different people, which use some of the same names.

**h9 The Rosicrucians.**
1. A secret order appears in print (1614). Was it real? Nobody has shown that it was
2. Christian Rosenkreutz, the story the *Fame* tells
3. Their first rule: cure the sick, and ask for no payment (the *Fame*)
4. New stars (the *Confession* points to new stars in Serpentarius and Cygnus; a famous one was seen in Serpentarius in 1604)
5. The Chymical Wedding, seven days
6. Challenge

**h10 The Golden Dawn.**
1. London, 1888: who, and the doubted letters [17, 18]
2. Steps and grades (why our levels echo theirs, and where they do not)
3. Four suits, four elements
4. Cards and the sky (how they gave planets and signs to the major cards)
5. The deck on your table (Waite and Pamela Colman Smith, both members [25])
6. A little each day (a daily card or a minute of attention, as a habit)
7. Challenge. Ends with the one link to Kabbalah

**h11 Your own Great Work.**
1. Your keys (the seven principles again, now yours to choose from)
2. Your elements (the learner's Sun, Moon and Rising; with no birth details saved, the same lesson uses today's sky and says so)
3. Your four stages (pick one change from a short list of ordinary ones, such as learning a skill or moving home, and lay the four stages over it)
4. Your stone (pick the metal and the principle you want to work with)
5. Challenge

Choices in `h11` are taps, never typing. They are kept only inside the learner's existing progress record.

**i3 Last reading.** The whole Tablet picture. The learner explains each part.

### Changes to lessons already written
Ids, questions and scoring stay. Words change only where they are now untrue:
- `w1-1` and `w3`: the order of what comes next, and "the map is a stone wheel".
- "Three principles" becomes **"Three Essentials"** everywhere a learner sees it, so it is never confused with the seven principles. Code names may stay.
- `w1-6` (the fifth element): Aristotle's view first, then "later writers said it joins the other four", labelled Later. It may open with the legend of the angel and Hermes [30].
- The **stone wheel** stays inside lessons as their teaching picture. It is no longer the course map.

## 4. The path: the staff
The course page shows Hermes' staff. The learner starts at the foot and climbs. Each unit is a round badge where the two serpents cross; readings are larger gates between levels.

- **Left, always: In the world.** One picture of the idea at work.
- **Right, always: In you.** A few words.
- The table of both is in the plan, "The path: the Serpents", and is used as written.
- **Clarity rule:** if a link needs more than one short sentence, it is not shown.

**The staff wakes.** It starts dim. As units are finished:
- the serpents glow up to the last finished badge, violet on the left and blue on the right;
- at each reading passed, the level's name lights;
- after the last reading, the wings open and the whole staff is lit.
With reduced motion set, the lit state is simply shown, with no movement.

Badges: finished, here now, open, locked, on its way (not written yet). Tapping a badge opens the unit: its one-line idea, its two links with a sentence each, its chapters and lessons, and its reward. On opening, the page scrolls to where the learner is. On a phone the side tiles sit beside each badge, smaller, as in the mock-up; text never drops below 13px.

## 5. The Tablet picture
One emblem that fills in as the learner goes. By the end they can read all of it. It is based on the "Emerald Tablet of Hermes" emblem that circulated with the Tablet from the late 1500s [4].

**What the course must say about it:** the emblem is probably not a drawing *of* the Tablet. It looks to have been made separately, among followers of Paracelsus, and joined to it later [4]. The label is **Later**.

| Finished | What lights | In the original emblem? |
|---|---|---|
| Unit 1 | The cup, and Mercury's sign under it | Yes |
| Unit 2 | The line between the sphere of heaven and the sphere of earth: above and below | Spheres yes; tying them to the principles is our idea |
| Unit 3 | The four elements in the earth sphere, Ether in the sphere of heaven | Spheres yes; the element signs are ours |
| Unit 4 | Three shields: eagle (Mercury, spirit), lion (Sulphur, soul), star (Salt, body) | Yes |
| Unit 5 | The seven planets, each in the colour of its metal | Yes |
| Unit 6 | The ring at the centre turns black, white, yellow, then red | Ring yes; the colours are ours |
| Unit 7 | The motto round the edge, whose first letters spell VITRIOL | Yes |
| Unit 8 | A border of the twelve signs | No: our frame |
| Unit 9 | A rose at the foot of the frame | No: our frame |
| Unit 10 | Four suit signs at the corners of the frame | No: our frame |
| Unit 11 | The whole picture, lit, with the learner's Sun sign marked | No: our frame |

The picture is newly drawn for Lumerian as SVG, not copied from a scan. Everything from units 8 to 11 sits in an **outer frame**, so that old and new never mix. A line under the picture says so.

It has its own tab. Tapping a lit part says what it is, with its trust label. Parts not yet reached are faint outlines marked "Unit 7", and so on.

The staff is how you move; the Tablet is what you gather. The course page shows a small Tablet beside "Continue".

## 6. Lessons
### The usual shape
1. **Quick recall** (section 7).
2. Teaching and questions, as now.
3. From unit 6 on, one **"Say it in the language"** step: the idea written with words already learned. For nigredo: Earth, Salt, Lead, Rhythm.
4. One **"In you"** question to think about. It is not scored and nothing is typed.
5. Continue.

The three panels in the lesson mock-up (The Work, In the world, In you) are used in units 6 to 8, where a stage needs to be seen three ways.

### Trust labels
Every new teaching step carries one of four labels. Old lessons get one label per lesson.

| Label | Means |
|---|---|
| **Ancient** | Before about 600 AD |
| **Later** | About 600 to 1850 |
| **Modern** | After 1850 |
| **Our idea** | A link Lumerian makes to help you learn |

The label is a small word with its own shape as well as colour. Tapping it gives one or two sentences and the source. A step that mixes ages is split in two. The label describes the **claim on the screen**, not the age of the thing it is about: "the Tablet's oldest known text is Arabic" is Later; "dissolution is like Polarity" is Our idea.

Labels that are fixed now: the seven principles are Modern; the seven stages in this order are Modern; VITRIOL is Later; the twelve operations are Later; Golden Dawn tables are Modern; metals and planets are Ancient; the Three Essentials are Later.

### The readings (idea C)
Each level ends with a scene told in four to six pictures. For each picture the learner chooses, from six words they know, the one or two that explain it. More than one answer can be right, and each right word has its own short reason. A wrong word gets a hint and another try. At the end their own choices are read back as one passage, and the staff wakes.

It cannot be failed. First-try answers count towards the score in the usual way. It pays the same as a challenge.

## 7. Quick recall (idea E)
A lesson in unit 2 or later opens with **one** question from an earlier *unit*, before its first step.

- It picks the thing due or weakest, using the record the app already keeps; something missed recently comes first.
- Marked "From before", so nobody thinks it belongs to today's lesson.
- It updates how well that thing is known. It does **not** count in the lesson's score, so it cannot spoil "without a mistake".
- Never in a challenge, a reading or a practice round, and never the same question as one in today's lesson.

Why: a 2013 review of ten study methods rated self-testing and spaced practice highest [28].

## 8. Levels, ranks and rewards
- The learner's title is their level: **Neophyte** from the start, **Adept** once `i1` is passed, **Master** once `i2` is passed. Passing `i3` completes the staff and adds "the staff is awake" beside Master.
- This **replaces** the five XP ranks (Apprentice to Maker of the Stone) in this course only **(my call)**. Two ladders at once would confuse. XP, the shared level, streaks and quests carry on unchanged.
- The tarot course also has a rank called "Adept". Both stay; on the profile each is shown with its course name.
- Chapter rewards keep the same formula. Nobody is paid twice, because rewards are kept by lesson id.
- Three new badges, one for each reading.
- Hermetics joins Home and the profile as a fourth course, as the code already foresees.

## 9. Names, pages and old links
| Now | Becomes |
|---|---|
| `alchemy.html`, "Alchemy" | `hermetics.html`, "Hermetics" |
| `work.html`, "The Work" | `hermetics-path.html`, "The Path of Hermes" |

- The old addresses stay and send people on, **keeping the part after #** (`alchemy.html#lead`, `work.html#l=w3-2`). They must work offline too, and still work if scripts are off (a plain link).
- Every link in the app points to the new pages. The menu entry, its icon (a caduceus) and its line change: "Hermes, the elements and the Great Work".
- The guide inside the orrery keeps its addresses (`#p=alchemy`, `#work=1`). Its visible heading becomes Hermetics; its articles on alchemy still say alchemy.
- Search words and page descriptions keep "alchemy", so people still find it.
- The Mysticism page drops its "The Hermetic Way" chapter and links to Hermetics in its related pages.

**The Hermetics front page**, top to bottom:
1. Title, and one line: "Alchemy, told by Hermes."
2. **Continue** card, with the small staff, the level and the next lesson.
3. Open to read at any time, as now: the four stages, the five elements, the seven metals, the Three Essentials.
4. New row: the seven principles, seven small tiles, each opening a short reading page.
5. Two doors: "Who is Hermes?" and "Where this comes from" (the four labels explained, and the book list).

Reading pages are never locked. Only lessons go in order.

**Course tabs:** Path, Tablet, Language, Practice, Rewards. "Language" is today's Elements tab, widened to show every word learned so far in five groups: principles, elements (with the four qualities), Essentials, metals, stages (with the operations). Old tab addresses (`#work`, `#elements`) open Path and Language.

## 10. People already learning
- Every finished lesson stays finished, with its best score. XP is untouched.
- **Anything already finished or open stays open,** even though new lessons now come before it. Today a lesson opens only if the one before it is done; that rule gains "or it is itself done".
- "Next" points to the first unfinished lesson in the new order. For most returning learners that is "Thoth, who knows the words".
- On their first visit they see one note: "The Work is now the Path of Hermes. Your finished lessons are safe. Two new units now come first." With two buttons: **Start with Hermes**, or **Carry on where I was**, which opens the lesson they would have had next in the old order.
- To make that second button true, a lesson is open if the lesson before it *in its own chapter* is done, or if it starts a chapter and every earlier chapter is done **or the learner had already reached it before the change**. What "had reached" means is worked out once from the old order, `w1` to `w6`, and saved.

## 11. Order of building
Each step can go live on its own.
1. **Neophyte, whole.** New names, pages and old links; the staff; the Tablet tab; labels; quick recall; units 1 to 5; first reading; returning learners. Units 6 and 8 (first half) stay playable. Everything else shows "on its way". Until unit 7 exists, a learner who finishes unit 6 may go on to `w6`.
2. **Adept.** Unit 7, second reading, "Say it in the language".
3. **Master.** `w7`, units 9 to 11, last reading, wings.
4. *The Kybalion* and the Emerald Tablet readable in the app's library **(my call: these two only)**.

**Before the words of any lesson are written,** its sources are opened and read, and the lesson's facts are listed with their reference numbers. What still blocks what:
- Unit 7: Hauck's book, for Fermentation's metal and Salt's stage. Until then lessons leave those two out.
- `w7`: Ceration or Incineration for Sagittarius. Keep Ceration, as the app does, unless Abraham or Principe shows otherwise.
- Unit 10: do not quote the 1918 tarot book as Waite.

## 12. Words and tone
- Plain, warm, short. A new word is explained the first time.
- Hermes does not talk as a character. Stories are told *about* him **(my call)**: invented speech from a god would blur what is ancient and what is ours.
- "In the story", "the book says" and "people believed" are used for legend and belief.
- What alchemists did is kept apart from what it can mean in you.
- The safety line stays on the welcome: history and symbol, nothing to mix or heat at home. Ice and steam in `i1` are pictures, not an experiment.
- No dashes of the long kind in learner text, as the tests already require.

## 13. Checks
Kept: the whole existing test suite, including every shuffle of every lesson. Tests that pin old names, counts or order are updated, not removed.

New, at least:
- The order of chapters, levels and readings is as in section 3, and each id is unique.
- Every new teaching step has a label and a source that exists in the reference list.
- Every unit has both links, each one sentence.
- A saved record from today (none, some, or all of `w1` to `w6` done) loses no lesson, XP or reward, and opens the right next lesson from each button.
- Old addresses reach the same place on the new pages.
- Recall: one question, from an earlier unit, never scored, never in a challenge.
- Each reading can be finished with every mix of right answers, and its passage always reads properly.
- "Three principles" appears nowhere a learner can see.
- By eye, on a phone and a wide screen: staff asleep, half awake and awake; Tablet empty, half and full; labels readable; keyboard and screen reader can use the staff and the Tablet; reduced motion.

## 14. Limits
- Same tools as the rest of the app. No new packages.
- Works offline like the other courses. The new pages and art are added to the offline list.
- Saved progress keeps its shape (`learn.work`). New fields may be added, and older versions of the app must be able to ignore them.
- New art is drawn in code or made to match the existing flasks and metals, and kept small.

## 15. Left to the builder
File layout, exact lesson wording within these topics, motion and timing, exact colours within the mock-ups, how recall picks between equals, badge names, and icon drawing.
