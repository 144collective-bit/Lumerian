// The seven principles of The Kybalion (1908): what the book says, what that means in a few plain words, scenes to know each one
// by, and a thin line drawing for each. It imports nothing, so that the kit, the lessons and the pages can all use it.
export type Key = 'mentalism' | 'correspondence' | 'vibration' | 'polarity' | 'rhythm' | 'cause' | 'gender';
export const KEYS: Key[] = ['mentalism', 'correspondence', 'vibration', 'polarity', 'rhythm', 'cause', 'gender'];
export const isKey = (k: string): k is Key => (KEYS as string[]).includes(k);

/** `says` is the book's own line, word for word. */
export const KEY: Record<Key, { name: string; says: string; does: string; scenes: string[] }> = {
  mentalism: { name: 'Mentalism', says: 'THE ALL is MIND; The Universe is Mental.', does: 'First a thought, then a thing',
    scenes: ['A baker pictures a cake, and only then breaks the eggs.', 'A song is in someone’s head before anyone can hear it.', 'A garden is planned in winter, while the ground is still bare.'] },
  correspondence: { name: 'Correspondence', says: 'As above, so below; as below, so above.', does: 'Small things mirror great ones',
    scenes: ['A small globe shows you the shape of the whole Earth.', 'The veins of a leaf branch like a river seen from the air.', 'A model of a ship has the same masts and decks as the real one.'] },
  vibration: { name: 'Vibration', says: 'Nothing rests; everything moves; everything vibrates.', does: 'Nothing is ever quite still',
    scenes: ['A plucked string trembles too fast for you to follow.', 'A table looks still, but its tiniest parts never stop moving.', 'You touch a bell that is ringing, and feel it buzz.'] },
  polarity: { name: 'Polarity', says: 'Everything is Dual; everything has poles', does: 'Opposites are two ends of one scale',
    scenes: ['Hot and cold are marked on the same thermometer.', 'One dial takes a lamp from dim to bright.', 'A whisper and a shout are both voices, one soft and one loud.'] },
  rhythm: { name: 'Rhythm', says: 'Everything flows, out and in; everything has its tides', does: 'What swings one way swings back',
    scenes: ['The tide goes out, and later it comes back in.', 'You breathe in, and then you breathe out.', 'Winter turns to summer, and summer turns to winter again.'] },
  cause: { name: 'Cause and Effect', says: 'Every Cause has its Effect; every Effect has its Cause', does: 'Nothing happens without a reason',
    scenes: ['One stone is pushed, and the whole row falls.', 'Nobody watered the plant, so its leaves turned brown.', 'The path is wet this morning. It must have rained in the night.'] },
  gender: { name: 'Gender', says: 'Gender is in everything', does: 'One side gives, one receives, and both are needed',
    scenes: ['Oil is poured out, and the lamp takes it in.', 'A seed falls, and the soil takes it in.', 'One friend speaks, and the other listens.'] },
};
/** The principles met so far, each in a lesson of its own. The last lesson asks about all seven. */
export const keysMet = (done: Record<string, unknown>): Key[] => KEYS.filter((_, i) => done[`h2-${i + 1}`] || done['h2-8']);

/** What is drawn, in a square of 100: a dot inside an eye, two mirrored triangles, three ripples, a bar with two ends, a pendulum,
 *  three falling stones, and a flame above a bowl. */
const LINES: Record<Key, string> = {
  mentalism: '<path d="M7 50Q50 9 93 50Q50 91 7 50Z"/><circle cx="50" cy="50" r="17"/><circle class="dot" cx="50" cy="50" r="5.5"/>',
  correspondence: '<path d="M50 9L82 46H18Z"/><path d="M50 91L82 54H18Z"/>',
  vibration: '<ellipse cx="50" cy="60" rx="13" ry="6"/><ellipse cx="50" cy="60" rx="28" ry="14"/><ellipse cx="50" cy="60" rx="43" ry="23"/><path d="M50 13C55 21 57 25 57 29A7 7 0 0 1 43 29C43 25 45 21 50 13Z"/>',
  polarity: '<path d="M29 50H71"/><circle cx="18" cy="50" r="11"/><circle class="dot" cx="82" cy="50" r="11"/><path d="M40 44V56M50 41V59M60 44V56"/>',
  rhythm: '<path d="M33 8H67M50 8L75 70"/><circle class="dot" cx="78" cy="77" r="9"/><path d="M22 77A74 74 0 0 0 66 81"/><circle cx="22" cy="77" r="3.5"/>',
  cause: '<path d="M6 86H94"/><rect x="18" y="40" width="13" height="46" rx="4" transform="rotate(50 31 86)"/><rect x="44" y="40" width="13" height="46" rx="4" transform="rotate(26 57 86)"/><rect x="70" y="40" width="13" height="46" rx="4" transform="rotate(7 83 86)"/>',
  gender: '<path d="M53 3C55 17 70 22 68 37C67 46 59 51 50 51S33 46 32 36C31 28 36 24 38 17C41 20 43 23 43 27C49 21 54 13 53 3Z"/><path d="M50 51C43 46 44 40 50 34C56 40 57 46 50 51Z"/><path d="M12 61H88C86 78 70 87 50 87S14 78 12 61Z"/><path d="M36 94H64"/>',
};
/** The drawing of one principle; `lit` gives it its light. */
export const keySvg = (k: Key, lit = false): string => `<svg class="kyg${lit ? ' lit' : ''}" viewBox="0 0 100 100" aria-hidden="true">${LINES[k]}</svg>`;
/** All seven round a star of seven points, the first at the top. */
export function keysSvg(): string {
  const at = (i: number, d: number) => { const a = (-90 + (i * 360) / 7) * (Math.PI / 180); return [150 + d * Math.cos(a), 150 + d * Math.sin(a)].map((n) => n.toFixed(1)); };
  return `<svg class="kyg lit all" viewBox="0 0 300 300" aria-hidden="true"><path class="star" d="M${[0, 3, 6, 2, 5, 1, 4].map((i) => at(i, 88).join(' ')).join('L')}Z"/><circle class="star" cx="150" cy="150" r="88"/>${KEYS.map((k, i) => { const [x, y] = at(i, 122); return `<svg x="${Number(x) - 24}" y="${Number(y) - 24}" width="48" height="48" viewBox="0 0 100 100">${LINES[k]}</svg>`; }).join('')}</svg>`;
}
