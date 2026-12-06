// Lists of bodies shared by the 3D scene and the rest of the app, kept apart from the scene so the app
// can use them without loading the 3D library.
import { BODIES } from './correspondences';
import type { BodyId } from './ephemeris';

export type Mode = 'helio' | 'geo';
/** Bodies hidden unless "Minor bodies" is switched on. */
export const MINOR_IDS: BodyId[] = ['pallas', 'juno', 'vesta'];
export const ALL_IDS = Object.keys(BODIES) as BodyId[];
