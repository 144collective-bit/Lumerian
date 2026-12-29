import { useMemo, useRef, useState } from 'preact/hooks';
import { imageEl, NO_FILL, para, shapeEl, solid, textEl } from '../model/defaults';
import { activeEntry, book, canRedo, canUndo, goToPage, layout, previewMode, redo, select, selectedElements, showGuides, undo, view, zoom } from '../store/state';
import { addChapter, addElement, addPin, centered, copyLook, deleteSelected, duplicateSelected, groupSelected, pasteLook, spaceSelected, ungroupSelected } from './actions';
import { Icon } from './controls';
import { Backdrop } from './dialogs';
import { finding } from './finding';
import { nameOf } from './Overview';
import { clearLines, hasLines } from './Rulers';
import { saveBookFile, saveWords } from './saving';
import { switchTheme, theme } from './theme';
import { remember } from '../store/remember';
import { copiedLook, dialog, focusFirst, fullView, goToBook, MOD, panel, rulers, toggleRulers, type PanelId } from './ui';

interface Do {
  name: string;
  icon: string;
  keys?: string;
  /** Other words people look for it by. */
  also?: string;
  run: () => void;
}

/** Everything that can be done from the search box, for what is open and chosen now. */
function actions(): Do[] {
  const b = book.value!, sel = selectedElements.value, accent = b.styles.label?.color ?? '#8a6a2f';
  const open = (id: PanelId) => () => (panel.value = id);
  const text = (style: string, words: string, w: number, h: number) => () => addElement(textEl(centered(w, h), para(words), style));
  return [
    ...(sel.length ? [
      { name: 'Copy look', icon: 'brush', keys: `${MOD} Alt C`, also: 'style format painter colours', run: copyLook },
      ...(copiedLook.value ? [{ name: 'Paste look', icon: 'brush', keys: `${MOD} Alt V`, also: 'style format', run: () => pasteLook() }] : []),
      ...(sel.length > 1 ? [{ name: 'Group the chosen items', icon: 'group', keys: `${MOD} G`, run: groupSelected }] : []),
      ...(sel.some((e) => e.group) ? [{ name: 'Ungroup', icon: 'ungroup', keys: `${MOD} Shift G`, run: ungroupSelected }] : []),
      ...(sel.length > 2 ? [{ name: 'Space evenly across', icon: 'space-x', also: 'distribute horizontally', run: () => spaceSelected('x') }, { name: 'Space evenly down', icon: 'space-y', also: 'distribute vertically', run: () => spaceSelected('y') }] : []),
      ...(sel.length === 1 && view.value.kind !== 'cover' ? [{ name: 'Repeat this item on other pages', icon: 'repeat', also: 'master every page link', run: () => (dialog.value = 'repeat') }] : []),
      { name: 'Duplicate', icon: 'copy', keys: `${MOD} D`, run: () => duplicateSelected() },
      { name: 'Delete the chosen items', icon: 'trash', keys: 'Del', also: 'remove', run: deleteSelected },
    ] : []),
    { name: 'Add text', icon: 'text', also: 'text box body words', run: text('body', 'Write your text here. Double-click to edit.', 120, 60) },
    { name: 'Add a title', icon: 'text', also: 'text box', run: text('title', 'Title', 150, 30) },
    { name: 'Add a heading', icon: 'text', also: 'text box', run: text('heading', 'Heading', 120, 12) },
    { name: 'Add a caption', icon: 'text', also: 'text box', run: text('caption', 'Caption', 100, 10) },
    { name: 'Add a pull quote', icon: 'quote', also: 'text box', run: text('quote', '“A memorable line.”', 130, 30) },
    { name: 'Add a picture frame', icon: 'image', also: 'image photo', run: () => addElement(imageEl(centered(100, 75))) },
    { name: 'Add a box', icon: 'shape', also: 'rectangle shape panel', run: () => addElement(shapeEl(centered(80, 50), { fill: solid(accent) })) },
    { name: 'Add a frame', icon: 'shape', also: 'border shape outline', run: () => addElement(shapeEl(centered(120, 80), { fill: NO_FILL, stroke: { width: 0.6, color: accent }, double: true })) },
    { name: 'Add a line', icon: 'minus', also: 'rule divider', run: () => addElement(shapeEl(centered(80, 4), { shape: 'line', stroke: { width: 0.4, color: accent } })) },
    { name: 'Add a page', icon: 'plus', also: 'new layout', run: () => (dialog.value = 'add-page') },
    { name: 'Add a chapter', icon: 'plus', also: 'new text', run: () => void addChapter() },
    { name: 'Note on this page', icon: 'pin', keys: 'N', also: 'comment reminder', run: addPin },
    { name: 'Find and replace', icon: 'find', keys: `${MOD} F`, also: 'search words', run: open('find') },
    { name: 'See all pages', icon: 'overview', keys: 'O', also: 'overview order move', run: () => (fullView.value = 'overview') },
    { name: 'Read the book', icon: 'read', keys: 'R', also: 'reading view full screen turn pages', run: () => (fullView.value = 'reading') },
    { name: 'Check the spelling', icon: 'words', also: 'dictionary words typos', run: () => (remember('words-part', 'spelling'), (panel.value = 'words')) },
    { name: 'Check for consistency', icon: 'words', also: 'capitals hyphens doubled words spaces', run: () => (remember('words-part', 'same'), (panel.value = 'words')) },
    { name: 'Change a colour all over', icon: 'drop', also: 'recolour swap replace colours', run: () => (dialog.value = 'colours') },
    { name: rulers.value ? 'Hide the rulers' : 'Rulers and your own lines', icon: 'ruler', keys: 'L', also: 'guides measure snap', run: toggleRulers },
    ...(hasLines() ? [{ name: 'Clear your lines', icon: 'ruler', also: 'guides rulers remove', run: clearLines }] : []),
    ...(view.value.kind !== 'cover' && b.pages.find((p) => p.id === activeEntry.value)?.type === 'design' ? [{ name: 'Save this page as a layout', icon: 'layout', also: 'template keep reuse', run: () => (dialog.value = 'save-layout') }] : []),
    { name: 'Save pages as pictures', icon: 'image', also: 'export image jpg png cover share', run: () => (dialog.value = 'pictures') },
    { name: 'Quick proof PDF', icon: 'print', also: 'export share small', run: () => (dialog.value = 'proof') },
    { name: 'Save the words as a Word file', icon: 'words', also: 'export docx text proofreader', run: () => void saveWords() },
    { name: 'Save the book file', icon: 'save', also: 'back up backup export download', run: () => void saveBookFile() },
    { name: 'Saved versions', icon: 'history', keys: `${MOD} S`, also: 'save version history copy back compare changes', run: () => (dialog.value = 'versions') },
    { name: 'Print check', icon: 'check', also: 'preflight problems', run: () => (dialog.value = 'preflight') },
    { name: 'Export', icon: 'export', also: 'save book file pdf epub download back up', run: () => (dialog.value = 'export') },
    ...(canUndo.value ? [{ name: 'Undo', icon: 'undo', keys: `${MOD} Z`, run: undo }] : []),
    ...(canRedo.value ? [{ name: 'Redo', icon: 'redo', keys: `${MOD} Shift Z`, run: redo }] : []),
    { name: showGuides.value ? 'Hide guides' : 'Show guides', icon: 'grid', keys: 'G', run: () => (showGuides.value = !showGuides.value) },
    { name: previewMode.value ? 'Stop the preview' : 'Preview as printed', icon: 'eye', keys: 'P', run: () => (previewMode.value = !previewMode.value) },
    { name: 'Fit the pages to the window', icon: 'zoom-out', keys: `${MOD} 0`, also: 'zoom', run: () => (zoom.value = 0) },
    { name: 'Actual size', icon: 'zoom-in', keys: `${MOD} 1`, also: 'zoom 100', run: () => (zoom.value = 1) },
    { name: theme.value === 'dark' ? 'Light look' : 'Dark look', icon: theme.value === 'dark' ? 'sun' : 'moon', also: 'theme mode colours', run: switchTheme },
    { name: 'Layouts', icon: 'layout', also: 'templates panel', run: open('layouts') },
    { name: 'Images', icon: 'image', also: 'pictures panel upload', run: open('images') },
    { name: 'Text styles and colours', icon: 'style', also: 'fonts swatches house style panel', run: open('styles') },
    { name: 'Notes', icon: 'pin', also: 'panel', run: open('notes') },
    { name: 'Book details, size and margins', icon: 'book', also: 'title author panel', run: open('book') },
    { name: 'Edit the index', icon: 'list', run: () => (dialog.value = 'index') },
    { name: 'Split into volumes', icon: 'book', run: () => (dialog.value = 'volumes') },
    { name: 'Keyboard and mouse', icon: 'help', keys: '?', also: 'shortcuts', run: () => (dialog.value = 'shortcuts') },
    { name: 'All books', icon: 'home', also: 'library shelf close', run: () => goToBook(null) },
  ];
}

const low = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").normalize('NFD').replace(/\p{M}/gu, '');
/** How well a name answers the words typed: every word must start a word of it, or be inside it. Lower is better; null is no. */
function rank(q: string, name: string, also = ''): number | null {
  const n = low(name), a = low(also);
  if (n.startsWith(q)) return 0;
  let worst = 1;
  for (const w of q.split(/\s+/)) {
    if (n.split(/[^\p{L}\p{N}']+/u).some((x) => x.startsWith(w))) continue;
    if (a.split(/\s+/).some((x) => x.startsWith(w))) worst = Math.max(worst, 2);
    else if (w.length > 1 && n.includes(w)) worst = Math.max(worst, 3);
    else return null;
  }
  return worst;
}

export function SearchBox() {
  const [q, setQ] = useState(''), [on, setOn] = useState(0), list = useRef<HTMLDivElement>(null);
  const b = book.value!, l = layout.value, close = () => (dialog.value = null);
  const all = useMemo(actions, []);
  const pages = useMemo<Do[]>(() => [
    { name: 'Cover', icon: 'book', run: () => ((view.value = { kind: 'cover' }), select('cover', [])) },
    ...b.pages.flatMap((e) => {
      const first = l?.firstPage[e.id], name = nameOf(e);
      return first === undefined || !name ? [] : [{ name, icon: e.type === 'flow' ? 'text' : 'pages', keys: `Page ${first + 1}`, also: (e.type === 'design' && e.tocTitle) || '', run: () => (goToPage(first), select(e.id, [])) }];
    }),
  ], []);
  const words = low(q.trim()), n = /^(?:p(?:age)?\s*)?(\d+)$/.exec(words);
  const best = (from: Do[], max: number) => from.map((d, i) => ({ d, i, r: rank(words, d.name, d.also) })).filter((x) => x.r !== null).sort((x, y) => x.r! - y.r! || x.i - y.i).slice(0, max).map((x) => x.d);
  const count = l?.pages.length ?? 0;
  const groups: [string, Do[]][] = !words
    ? [['Actions', all.slice(0, 60)]]
    : [
        ['Go to', [...(n && +n[1] >= 1 && +n[1] <= count ? [{ name: `Page ${+n[1]}`, icon: 'pages', run: () => {
          const e = b.pages[l!.pages[+n[1] - 1].entryIndex];
          if (e) activeEntry.value = e.id;
          goToPage(+n[1] - 1);
          select('', []);
        } }] : []), ...best(pages, 7)]],
        ['Actions', best(all, 8)],
        ['In the words', [{ name: `Find “${q.trim()}” in the book`, icon: 'find', run: () => ((finding.value = { ...finding.value, words: q.trim() }), (panel.value = 'find')) }]],
      ];
  const flat = groups.flatMap(([, d]) => d), at = Math.min(on, flat.length - 1);
  const run = (d?: Do) => {
    if (!d) return;
    close();
    // after the box has gone, and given the focus back
    setTimeout(d.run, 0);
  };
  const move = (by: number) => {
    setOn((at + by + flat.length) % flat.length);
    requestAnimationFrame(() => list.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' }));
  };
  let i = -1;
  return (
    <Backdrop onClose={close}>
      <div class="modal search" role="dialog" aria-modal="true" aria-label="Search">
        <div class="search-in">
          <Icon name="find" />
          <input
            ref={focusFirst}
            type="text"
            value={q}
            placeholder="Go to a page, or do something"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-list"
            aria-activedescendant={`search-${at}`}
            autoComplete="off"
            spellcheck={false}
            onInput={(e) => (setQ(e.currentTarget.value), setOn(0))}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') (e.preventDefault(), move(1));
              else if (e.key === 'ArrowUp') (e.preventDefault(), move(-1));
              else if (e.key === 'Enter') (e.preventDefault(), run(flat[at]));
            }}
          />
          <kbd>Esc</kbd>
        </div>
        <div class="search-list" id="search-list" role="listbox" ref={list}>
          {groups.map(([title, items]) => items.length > 0 && (
            <section key={title}>
              <h3>{title}</h3>
              {items.map((d) => {
                const k = ++i;
                return (
                  <button type="button" key={title + d.name + d.keys} id={`search-${k}`} role="option" aria-selected={k === at} tabIndex={-1} class={k === at ? 'on' : ''} onPointerMove={() => on !== k && setOn(k)} onClick={() => run(d)}>
                    <Icon name={d.icon} />
                    <span>{d.name}</span>
                    {d.keys && <small>{d.keys}</small>}
                  </button>
                );
              })}
            </section>
          ))}
        </div>
      </div>
    </Backdrop>
  );
}
