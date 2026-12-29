import { matchesIn, PARAGRAPH, replaceInBook, textsOf, type FindOptions } from './find';
import type { Book } from './types';

/**
 * Things written two ways, and slips of the typing kind. Nothing here says which way is right, only that the book
 * does not keep to one.
 */
export interface Finding {
  /** The same for as long as the words are, so a finding left alone stays left alone. */
  id: string;
  kind: 'spelling' | 'hyphen' | 'capitals' | 'doubled' | 'spaces' | 'quotes';
  /** What was found, most used first. For a slip, there is one, and `fix` puts it right. */
  forms: Form[];
  fix?: string;
}
export interface Form {
  text: string;
  count: number;
  /** How to find it in the book, and what to change it to when that is not another form. */
  look: FindOptions;
  by?: string;
}

const exact: FindOptions = { matchCase: true, wholeWord: true };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plain = (s: string) => s.replace(/[‘’]/g, "'");
const NOT = "(?![\\p{L}\\p{N}])";

// ---------- one word, two spellings ----------

const PAIRS = `grey gray|judgement judgment|ageing aging|mould mold|plough plow|sceptic skeptic|sceptical skeptical|towards toward|afterwards afterward|learnt learned|dreamt dreamed|leapt leaped|spelt spelled
defence defense|offence offense|fulfil fulfill|skilful skillful|wilful willful|acknowledgement acknowledgment|centre center|centres centers|centred centered|theatre theater|fibre fiber|sceptre scepter|spectre specter|lustre luster|sombre somber|ochre ocher
catalogue catalog|dialogue dialog|analogue analog|pyjamas pajamas|cosy cozy|okay ok|kabbalah qabalah cabala kabala cabbala qabbalah|sephirah sefirah|sephiroth sefirot sephirot|yhvh yhwh`
  .split(/[|\n]/).map((p) => p.split(' '));
const PAIR_KEY = new Map(PAIRS.flatMap((p) => p.map((w) => [w, p[0]])));

/** Spellings of one word come to the same key: colour and color, realise and realize, travelled and traveled, café and cafe. */
export function spellingKey(word: string): string {
  const w = plain(word).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  return (PAIR_KEY.get(w) ?? w)
    .replace(/^((?:un|dis|mis)?(?:col|fav|hon|lab|neighb|behavi|harb|hum|flav|arm|vap|rum|sav|val|od|splend|endeav|rig|cand|parl|glam|ferv|vig|ard|sacc))our/, '$1or')
    // “prise” and “prize” are two words; any other pair is one
    .replace(/(?<!^pr)is(e|es|ed|ing|ers?|ations?)$/, 'iz$1')
    .replace(/ys(e|es|ed|ing)$/, 'yz$1')
    .replace(/^(travel|cancel|label|level|model|signal|jewel|marvel|counsel|quarrel|fuel|total|equal|dial|tunnel|panel|channel|revel|shovel|unravel|spiral|initial)l(ed|ing|ers?|ous|ously|ors?)$/, '$1$2');
}

const byCount = (a: Form, b: Form) => b.count - a.count || a.text.localeCompare(b.text);
const form = (text: string, count: number, look: FindOptions = exact, by?: string): Form => ({ text, count, look, ...(by !== undefined && { by }) });

function wordForms(texts: string[]): Finding[] {
  const words = new Map<string, number>(), hyphens = new Map<string, number>();
  for (const t of texts) {
    for (const m of plain(t).matchAll(/(?<![\p{L}\p{N}])\p{L}[\p{L}\p{M}]*(?:'\p{L}+)*(?:-\p{L}[\p{L}\p{M}]*)*/gu)) {
      const w = m[0];
      if (w === w.toUpperCase() && w.length > 1) continue;
      const map = w.includes('-') ? hyphens : words;
      map.set(w.toLowerCase(), (map.get(w.toLowerCase()) ?? 0) + 1);
    }
  }
  const out: Finding[] = [], groups = new Map<string, string[]>();
  for (const w of words.keys()) {
    const k = spellingKey(w);
    groups.set(k, [...(groups.get(k) ?? []), w]);
  }
  for (const [k, all] of groups) if (all.length > 1) out.push({ id: `spelling:${k}`, kind: 'spelling', forms: all.map((w) => form(w, words.get(w)!, { matchCase: false, wholeWord: true })).sort(byCount) });
  for (const [w, n] of hyphens) {
    const one = w.replace(/-/g, '');
    if (words.has(one)) out.push({ id: `hyphen:${one}`, kind: 'hyphen', forms: [form(w, n, { matchCase: false, wholeWord: true }), form(one, words.get(one)!, { matchCase: false, wholeWord: true })].sort(byCount) });
  }
  return out;
}

// ---------- capitals ----------

/** After a word in small letters, or one and a comma: inside a sentence. */
const INSIDE = "(?<=(?<![\\p{L}\\p{N}'’])\\p{Ll}+[,;:]? ";
const NAME = new RegExp(`${INSIDE})\\p{Lu}[\\p{L}'’]*(?: (?:(?:of|of the|in the|the|for) )?\\p{Lu}[\\p{L}'’]*)+`, 'gu');
const LITTLE = /^(?:The|A|An) /;

/** Names of two words or more that also appear in small letters. Only capitals inside a sentence count: headings and first words have their own. */
function capitals(texts: string[]): Finding[] {
  const whole = texts.join(PARAGRAPH), names = new Map<string, Set<string>>();
  for (const m of whole.matchAll(NAME)) {
    const name = m[0].replace(LITTLE, '');
    if (!name.includes(' ') || name === name.toUpperCase()) continue;
    names.set(name.toLowerCase(), (names.get(name.toLowerCase()) ?? new Set()).add(name));
  }
  const low = whole.toLowerCase(), letter = /[\p{L}\p{N}]/u, out: Finding[] = [];
  for (const [key, forms] of names) {
    let n = 0;
    if (low.length === whole.length) for (let i = low.indexOf(key); i >= 0; i = low.indexOf(key, i + 1)) if (whole.startsWith(key, i) && !letter.test(whole[i - 1] ?? ' ') && !letter.test(whole[i + key.length] ?? ' ')) n++;
    if (!n && forms.size < 2) continue;
    const inside = (f: string) => ({ ...exact, pattern: new RegExp(`${INSIDE}(?:(?:The|A|An) )?)${esc(f)}${NOT}`, 'gu') });
    const list = [...forms].map((f) => form(f, texts.reduce((t, x) => t + matchesIn(x, '', inside(f)).length, 0), inside(f)));
    if (n) list.push(form(key, n));
    out.push({ id: `capitals:${key}`, kind: 'capitals', forms: list.sort(byCount) });
  }
  return out;
}

// ---------- slips ----------

const TWICE = /(?<![\p{L}\p{N}'’-])(\p{L}+) \1(?![\p{L}\p{N}'’-])/giu;
/** Words that can rightly follow themselves. */
const MAY = new Set(['had', 'that', 'is', 'no', 'very', 'ha', 'so', 'on']);

function slips(texts: string[], boxes: string[]): Finding[] {
  const out: Finding[] = [], twice = new Map<string, number>();
  for (const t of texts) for (const m of t.matchAll(TWICE)) if (!MAY.has(m[1].toLowerCase())) twice.set(m[0], (twice.get(m[0]) ?? 0) + 1);
  for (const [w, n] of twice) out.push({ id: `doubled:${w.toLowerCase()}`, kind: 'doubled', forms: [form(w, n, exact, w.split(' ')[0])], fix: `Make it “${w.split(' ')[0]}”` });
  const count = (o: FindOptions, all: string[]) => all.reduce((n, t) => n + matchesIn(t, '', o).length, 0);
  const slip = (id: string, kind: Finding['kind'], text: string, pattern: RegExp, by: string, fix: string) => {
    const look = { ...exact, pattern, boxesOnly: true }, n = count(look, boxes);
    if (n) out.push({ id, kind, forms: [form(text, n, look, by)], fix });
  };
  // a line laid out with spaces on purpose has a row of them, or signs around them
  slip('spaces:two', 'spaces', 'Two spaces between words', /(?<=[\p{L}\p{N},.;:!?’”)])[ \u00a0]{2}(?=[\p{L}\p{N}‘“(])/gu, ' ', 'Make them one');
  slip('spaces:before', 'spaces', 'A space before a comma or full stop', /(?<=[\p{L}\p{N}’”)]) +(?=[,.;:!?](?:[\s\u2029’”)]|$))/gu, '', 'Take them out');
  slip('quotes:apostrophe', 'quotes', "Straight apostrophes (')", /(?<=[\p{L}\p{N}])'/gu, '’', 'Make them curly');
  slip('quotes:open', 'quotes', 'Straight opening quotes (")', /(?<=^|[\s\u2029(\[—–])"(?=\S)/gu, '“', 'Make them curly');
  slip('quotes:close', 'quotes', 'Straight closing quotes (")', /(?<=\S)"/gu, '”', 'Make them curly');
  return out;
}

export function inconsistencies(book: Book): Finding[] {
  const all = textsOf(book), clean = (t: string) => t.replace(/<[^>]*>|\]\([^)]*\)/g, ' ');
  const texts = all.map((t) => (t.kind === 'chapter' ? clean(t.text) : t.text)), fine = new Set(book.checked?.fine);
  return [...slips(texts, all.filter((t) => t.kind === 'text').map((t) => t.text)), ...wordForms(texts), ...capitals(texts)].filter((f) => !fine.has(f.id));
}

/** Write a finding one way through the whole book: as one of its forms, or put right. Returns how many places changed. */
export function settle(draft: Book, f: Finding, as?: string): number {
  let n = 0;
  for (const x of f.forms) {
    if (f.fix) n += replaceInBook(draft, x.text, x.by ?? '', x.look);
    else if (as !== undefined && x.text !== as) n += f.kind === 'capitals' ? replaceInBook(draft, x.text, as, x.look) : sameCase(draft, x, as);
  }
  return n;
}

/** Other spellings keep the capital they were written with. */
function sameCase(draft: Book, x: Form, as: string): number {
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
  return replaceInBook(draft, x.text, as, exact) + replaceInBook(draft, cap(x.text), cap(as), exact) + replaceInBook(draft, x.text.toUpperCase(), as.toUpperCase(), exact);
}
