import { signal } from '@preact/signals';

export type PanelId = 'pages' | 'layouts' | 'images' | 'insert' | 'styles' | 'book';
export const panel = signal<PanelId>('pages');
export const dialog = signal<null | 'preflight' | 'export' | 'shortcuts' | 'add-page' | 'volumes' | 'index'>(null);
/** Text chapter open in the writing drawer. */
export const flowEditor = signal<string | null>(null);
/** Text boxes whose text does not fit. */
export const oversetIds = signal<Set<string>>(new Set());
/** Library screen or an open book. */
export const route = signal<{ screen: 'library' } | { screen: 'editor'; id: string }>({ screen: 'library' });
