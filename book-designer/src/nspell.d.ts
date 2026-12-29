declare module 'nspell' {
  interface Speller { correct(word: string): boolean; suggest(word: string): string[]; add(word: string): Speller }
  export default function nspell(aff: string, dic: string): Speller;
}
declare module '*.dic?raw' { const text: string; export default text; }
declare module '*.aff?raw' { const text: string; export default text; }
