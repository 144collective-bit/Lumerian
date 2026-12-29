import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { migrate } from '../model/migrate';
import type { Book } from '../model/types';
import { resolveProfile } from '../profiles';
import baseCss from '../render/base.css?inline';
import { bookCss } from '../render/css';
import { loadCoverPictures } from '../store/db';
import { FrontCover } from './Thumb';

/**
 * A book's own front cover, for the shelf. Each is drawn in a shadow root with its book's styles, since the
 * styles of two books would otherwise be in each other's way. Falls back to `children` when it cannot be drawn.
 */
export function CoverArt({ book, children }: { book: Book; children: preact.ComponentChildren }) {
  const host = useRef<HTMLSpanElement>(null), [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    let gone = false, draw = () => {};
    const el = host.current!, root = el.shadowRoot ?? el.attachShadow({ mode: 'open' });
    (async () => {
      try {
        const b = migrate(book), p = resolveProfile(b.profileId, b.customTrim);
        await loadCoverPictures(b);
        if (gone) return;
        const css = `${baseCss}${bookCss(b, p.trim.h)}.thumb{position:relative;overflow:hidden;background:#fff}`;
        draw = () => {
          if (el.clientWidth) render(<><style>{css}</style><FrontCover book={b} profile={p} width={el.clientWidth} /></>, root);
        };
        setOk(true);
        draw();
      } catch {
        if (!gone) setOk(false);
      }
    })();
    const ro = new ResizeObserver(() => draw());
    ro.observe(el);
    return () => {
      gone = true;
      ro.disconnect();
      render(null, root);
    };
  }, [book.updated]);
  return (
    <>
      <span ref={host} class="cover-real" hidden={ok === false} />
      {ok === false && children}
    </>
  );
}
