// The shapes the guide's written content takes. The prose lives in the files beside this one; the
// pages that show it (and the facts they add from the app's own data) are in ../guide.ts.

/** A block of prose: an optional heading, then its paragraphs. */
/** A run of prose under an optional heading; `deep` folds it behind "Go deeper", for detail a beginner can skip. */
export interface Block { h?: string; p: string[]; deep?: boolean }

/** One entry of the guide, with its own page. */
export interface Article {
  /** Fixed id, used in the page's address. */
  id: string;
  title: string;
  /** One line under the title: the entry in a sentence. */
  kicker: string;
  /** A few key words, separated by " · ". */
  keywords?: string;
  /** Facts for the panel beside the text, as [label, value] pairs. */
  facts?: [string, string][];
  body: Block[];
  /** Related entries, as paths: "astrology/signs/aries", "tarot/majors/major-16". */
  see?: string[];
}

/** The written guide to one tarot card. Its astrology and its place on the Tree are added by the app. */
export interface CardGuide {
  /** What the Rider-Waite-Smith picture shows, and what its symbols mean. One or two paragraphs. */
  image: string[];
  /** The card upright: its meaning in depth. Two paragraphs. */
  meaning: string[];
  /** The card reversed. One paragraph. */
  reversed: string;
  /** In matters of love and relationships. */
  love: string;
  /** In work, money and practical life. */
  work: string;
  /** In the inner life: spirit, growth, the self. */
  spirit: string;
  /** What the card advises, and a question it asks. */
  advice: string;
}

/** The written guide to one spread. Its positions and layout are in ../spreads.ts. */
export interface SpreadGuide {
  /** What the spread is for, in a sentence. */
  kicker: string;
  /** When to use it, how to lay it, how the positions talk to one another. */
  body: Block[];
  /** What each position asks, in the order of the spread's positions. */
  positions: string[];
  /** A short worked example or reading tip. */
  tip: string;
}
