import { useEffect, useMemo, useState } from 'preact/hooks';
import { inconsistencies, type Finding, type Form } from '../../model/consistency';
import type { FindOptions } from '../../model/find';
import { doubts, type Speller } from '../../model/spelling';
import type { Book } from '../../model/types';
import { remember, remembered } from '../../store/remember';
import { book } from '../../store/state';
import { addWords, forgetWord, leaveFinding, replaceWord, settleFinding } from '../actions';
import { Icon, Seg } from '../controls';
import { dictionary, english, setEnglish, type English } from '../dictionary';
import { checking, chosenHit, goToHit, hits } from '../finding';
import { ask } from '../ui';

type Part = 'spelling' | 'same';
const WHOLE: FindOptions = { matchCase: true, wholeWord: true };
const KINDS: [Finding['kind'][], string][] = [
  [['doubled', 'spaces', 'quotes'], 'Slips'],
  [['spelling', 'hyphen'], 'Spelt two ways'],
  [['capitals'], 'Capitals and small letters'],
];
const places = (n: number) => `${n.toLocaleString()} ${n === 1 ? 'place' : 'places'}`;

/** Which of the places a word is found at is on the page now, and going through them. */
function Places() {
  const n = hits.value.length, at = chosenHit.value;
  return (
    <div class="w-places">
      <span>{n ? `${Math.max(0, at) + 1} of ${n}` : 'Not in the book now'}</span>
      <button type="button" class="ghost" disabled={n < 2} title="Previous place" onClick={() => goToHit(at - 1)}><Icon name="up" /></button>
      <button type="button" class="ghost" disabled={n < 2} title="Next place" onClick={() => goToHit(at + 1)}><Icon name="down" /></button>
    </div>
  );
}

const show = (words: string, o: FindOptions) => {
  checking.value = { words, o };
  goToHit(0);
};
const hide = () => {
  checking.value = null;
  chosenHit.value = -1;
};

function Doubtful({ word, count, speller, onDone }: { word: string; count: number; speller: Speller; onDone: () => void }) {
  const ideas = useMemo(() => speller.suggest(word).slice(0, 6), [word, speller]), [own, setOwn] = useState(word);
  const change = (to: string) => (replaceWord(word, to), onDone());
  return (
    <div class="w-open">
      <Places />
      {ideas.length > 0 && (
        <div class="w-ideas">
          {ideas.map((s) => (
            <button type="button" key={s} title={`Change it to “${s}” in ${places(count)}`} onClick={() => change(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <form class="w-own" onSubmit={(e) => (e.preventDefault(), own.trim() && own !== word && change(own.trim()))}>
        <input value={own} aria-label={`Change “${word}” to`} spellcheck={false} onInput={(e) => setOwn(e.currentTarget.value)} />
        <button type="submit" disabled={!own.trim() || own === word}>{count === 1 ? 'Change' : `Change all ${count}`}</button>
      </form>
      <button type="button" class="wide" onClick={() => (addWords([word]), onDone())}>
        <Icon name="check" /> It is right: add to word list
      </button>
    </div>
  );
}

function Spelling({ seen, refresh }: { seen: Book; refresh: () => void }) {
  const [speller, setSpeller] = useState<Speller | null>(null), [failed, setFailed] = useState(false), [open, setOpen] = useState<string | null>(null), [mine, setMine] = useState(false);
  const e = english(), list = useMemo(() => (speller ? doubts(seen, speller) : null), [seen, speller]);
  const load = () => {
    let live = true;
    setFailed(false);
    setSpeller(null);
    dictionary(e).then((s) => live && setSpeller(s), () => live && setFailed(true));
    return () => void (live = false);
  };
  useEffect(load, [e]);
  const choose = (w: string | null) => {
    setOpen(w);
    if (w) show(w, WHOLE);
    else hide();
  };
  const own = seen.checked?.words ?? [], lang = seen.meta.language || 'en';
  if (failed) return <p class="hint pad">The dictionary did not load. <button type="button" class="link" onClick={load}>Try again</button></p>;
  if (!list) return <p class="hint pad" role="status">Reading the whole book…</p>;
  const next = (i: number) => {
    refresh();
    choose(list[i + 1]?.word ?? list[i - 1]?.word ?? null);
  };
  return (
    <>
      <p class="hint pad" role="status">
        {!/^en/i.test(lang) && 'Only English can be checked, and this book is set to another language. '}
        {list.length
          ? `${list.length.toLocaleString()} ${list.length === 1 ? 'word is' : 'words are'} not in the dictionary, rarest first. A slip is usually near the top; names come later.`
          : 'Every word is in the dictionary or your word list.'}
      </p>
      <div class="w-list">
        {list.slice(0, 300).map((d, i) => (
          <div key={d.word} class={`w-row${open === d.word ? ' on' : ''}`}>
            <button type="button" class="w-head" aria-expanded={open === d.word} onClick={() => choose(open === d.word ? null : d.word)}>
              <b>{d.word}</b>
              <small>{d.count}</small>
            </button>
            {open === d.word && <Doubtful word={d.word} count={d.count} speller={speller!} onDone={() => next(i)} />}
          </div>
        ))}
        {list.length > 300 && <p class="hint pad">The first 300 are listed. The rest follow as these are dealt with.</p>}
      </div>
      <div class="pad w-foot">
        {list.length > 1 && (
          <button
            type="button"
            class="wide"
            onClick={async () => {
              if (await ask(`Add all ${list.length} of these words to your word list? Look through them first: a slip added here is not shown again.`, 'Add them all')) (addWords(list.map((d) => d.word)), refresh(), choose(null));
            }}
          >
            All of these are right
          </button>
        )}
        {own.length > 0 && (
          <button type="button" class="link" aria-expanded={mine} onClick={() => setMine(!mine)}>
            {mine ? 'Hide your word list' : `Your word list, ${own.length} ${own.length === 1 ? 'word' : 'words'}`}
          </button>
        )}
        {mine && (
          <div class="w-ideas">
            {[...own].sort((a, b) => a.localeCompare(b)).map((w) => (
              <button type="button" key={w} title={`Take “${w}” off the list`} onClick={() => (forgetWord(w), refresh())}>
                {w} <Icon name="close" />
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function Consistency({ seen, refresh }: { seen: Book; refresh: () => void }) {
  const list = useMemo(() => inconsistencies(seen), [seen]), [open, setOpen] = useState<string | null>(null);
  const choose = (f: Finding | null, x?: Form) => {
    setOpen(f?.id ?? null);
    // the rarer way is the one more likely to want changing
    const y = x ?? f?.forms[f.forms.length - 1];
    if (y) show(y.text, y.look);
    else hide();
  };
  const settle = (f: Finding, as?: string) => (settleFinding(f, as), refresh(), choose(null));
  return (
    <>
      <p class="hint pad" role="status">
        {list.length ? 'Things the book writes in more than one way. Choose one to use everywhere, or leave it as it is.' : 'The book keeps to one way of writing everything, with no doubled words or stray spaces.'}
      </p>
      {KINDS.map(([kinds, title]) => {
        const some = list.filter((f) => kinds.includes(f.kind));
        return some.length > 0 && (
          <section class="w-list" key={title}>
            <h4>{title}</h4>
            {some.map((f) => (
              <div key={f.id} class={`w-row${open === f.id ? ' on' : ''}`}>
                <button type="button" class="w-head" aria-expanded={open === f.id} onClick={() => choose(open === f.id ? null : f)}>
                  <b>{f.fix ? f.forms[0].text : f.forms.map((x) => x.text).join(', ')}</b>
                  <small>{f.forms.reduce((n, x) => n + x.count, 0)}</small>
                </button>
                {open === f.id && (
                  <div class="w-open">
                    <Places />
                    {f.fix ? (
                      <button type="button" class="wide" onClick={() => settle(f)}>
                        {f.fix}{f.forms[0].count > 1 ? `, in ${places(f.forms[0].count)}` : ''}
                      </button>
                    ) : (
                      f.forms.map((x) => (
                        <div class="w-form" key={x.text}>
                          <button type="button" class={checking.value?.words === x.text ? 'on' : ''} title="Show where" onClick={() => choose(f, x)}>
                            {x.text} <small>{x.count}</small>
                          </button>
                          <button type="button" onClick={() => settle(f, x.text)}>Use this</button>
                        </div>
                      ))
                    )}
                    <button type="button" class="link" onClick={() => (leaveFinding(f), refresh(), choose(null))}>Leave as it is</button>
                  </div>
                )}
              </div>
            ))}
          </section>
        );
      })}
    </>
  );
}

/** Goes through the words of the whole book: spelling, and things written two ways. */
export function WordsPanel() {
  const b = book.value, [seen, setSeen] = useState(b), [part, setPart] = useState<Part>(remembered<Part>('words-part', 'spelling'));
  // a long book takes a moment to read, so typing on a page is not followed letter by letter
  useEffect(() => {
    const t = setTimeout(() => setSeen(book.peek()), 500);
    return () => clearTimeout(t);
  }, [b]);
  useEffect(() => (hide(), hide), []);
  if (!b || !seen) return null;
  const refresh = () => setSeen(book.peek());
  return (
    <div class="panel-body words-panel">
      <div class="w-top">
        <Seg<Part>
          value={part}
          onChange={(p) => (hide(), remember('words-part', p), setPart(p))}
          options={[{ value: 'spelling', label: 'Spelling' }, { value: 'same', label: 'Consistency' }]}
        />
        {part === 'spelling' && (
          <Seg<English> value={english()} onChange={setEnglish} options={[{ value: 'gb', label: 'British', title: 'Colour, centre, realise' }, { value: 'us', label: 'American', title: 'Color, center, realize' }]} />
        )}
      </div>
      {part === 'spelling' ? <Spelling seen={seen} refresh={refresh} /> : <Consistency seen={seen} refresh={refresh} />}
    </div>
  );
}
