// Builds public/data/vault.json: short Gaskell dictionary definitions for the planets, signs and
// elements, so the app's panels can quote them. Run from the orrery folder: npm run vault
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '..', 'Reference', 'Gaskell', 'Entries');
if (!existsSync(ROOT)) { console.log('vault not found, skipping'); process.exit(0); }

const entries = [];
for (const letter of readdirSync(ROOT)) {
  for (const file of readdirSync(join(ROOT, letter))) {
    if (!file.endsWith('.md')) continue;
    const text = readFileSync(join(ROOT, letter, file), 'utf8');
    const head = (text.match(/^headword:\s*"?(.+?)"?\s*$/m) ?? [])[1] ?? file.slice(0, -3);
    const def = (text.match(/## Short definition candidate[^\n]*\n+>\s*(.+)/) ?? [])[1];
    if (def) entries.push({ head, def: def.trim().slice(0, 360), path: `Reference/Gaskell/Entries/${letter}/${file.slice(0, -3)}` });
  }
}

const pick = (tests, max = 3) => {
  const out = [];
  for (const t of tests) for (const e of entries) if (t.test(e.head) && !out.includes(e) && out.length < max) out.push(e);
  return out.map((e) => ({ h: e.head, d: e.def, p: e.path }));
};
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const index = {
  body: {
    sun: pick([/^SUN$/, /^SUN OF RIGHTEOUSNESS/, /^SUN, MOON/]), moon: pick([/^MOON \(/]),
    mercury: pick([/MERCURY, THE PLANET/, /^HERMES/, /^THOTH/]), venus: pick([/^VENUS/, /PLANET VENUS/, /^APHRODITE/]),
    mars: pick([/^MARS, THE PLANET/, /MARS PLANET/, /^ARES/]), jupiter: pick([/^JUPITER/, /JUPITER PLANET/, /^ZEUS/]),
    saturn: pick([/^SATURN/, /PLANET SATURN/, /^CRONUS/]), uranus: pick([/^URANUS/]), neptune: pick([/^POSEIDON/, /^NEPTUNE/]),
    pluto: pick([/^HADES/, /^PLUTO/]), earth: pick([/^EARTH$/, /^EARTH \(/, /^EARTH ,/]), chiron: pick([/^CHIRON/, /^CENTAUR/]),
    ceres: pick([/^DEMETER/]), juno: pick([/^HERA\b/, /^JUNO/]), vesta: pick([/^HESTIA/, /^VESTA/]), pallas: pick([/^ATHENA/, /^PALLAS/, /^MINERVA/]),
    node: pick([/^DRAGON/], 2), snode: pick([/^DRAGON/], 2), lilith: pick([/^LILITH/]),
  },
  sign: Object.fromEntries(SIGNS.map((s) => [s, pick([new RegExp(`${s.toUpperCase()}, THE ZODIACAL SIGN`), /^ZODIAC OF TWELVE SIGNS/], 2)])),
  element: { Fire: pick([/^FIRE$/]), Water: pick([/^WATER$/, /^WATER \(/]), Air: pick([/^AIR AND/, /^AIR$/]), Earth: pick([/^EARTH$/]) },
  card: Object.fromEntries([[/^FOOL/], [/^MAGICIAN/, /^MAGIC/], [/^PRIESTESS/, /^ISIS$/], [/^EMPRESS/, /^QUEEN OF HEAVEN/], [/^EMPEROR/, /^KING$/], [/^HIEROPHANT/, /^PRIEST$/, /^HIGH PRIEST/],
    [/^LOVERS/, /^LOVE OF GOD/, /^LOVE$/], [/^CHARIOT/], [/^STRENGTH/, /^LION$/], [/^HERMIT/], [/^WHEEL/], [/^JUSTICE/], [/^SACRIFICE/], [/^DEATH UNTO/, /^DEATH OF A CONDITION/],
    [/^TEMPERANCE/, /^ANGELS?$/], [/^DEVIL/], [/^TOWER/], [/^STAR IN/, /^STARS$/], [/^MOON \(LOWER/, /^MOON \(HIGHER/], [/^SUN$/], [/^JUDGMENT/], [/^WORLD$/]]
    .map((tests, n) => [`major-${String(n).padStart(2, '0')}`, pick(tests, 2)])),
};
writeFileSync(join(import.meta.dirname, '..', 'public', 'data', 'vault.json'), JSON.stringify(index));
const n = Object.values(index).flatMap((g) => Object.values(g)).flat().length;
console.log(`vault index: ${n} quotations from ${entries.length} entries`);
