import { ROOM, OPENINGS } from '../layout.js';
export const W = ROOM.w / 2, D = ROOM.d / 2, H = ROOM.h, T = ROOM.wall;

// Ceiling luminaires: recessed 1.2 x 0.6 panels (on the 0.6 m tile grid) and two linear strips in the timber raft.
export const PANELS = [];
for (const x of [-3.0, 3.0]) for (const z of [-3.05, -1.25, 0.55, 2.35]) PANELS.push({ x, z, w: 1.2, d: 0.6 });
export const RAFT = { x: 1.32, z0: -3.3, z1: 3.1, y: 3.74, strip: 0.66, stripW: 0.09, pitch: 0.12 };
export const GRID = { x: 4.2, z0: -3.95, z1: 3.85, s: 0.6 };
export const BULK_N = { d: 0.42, y: 3.84 }, BULK_S = { d: 0.5, y: 3.78 };
export const WIN = OPENINGS.window, ENT = OPENINGS.entrance, WC = OPENINGS.ensuite;
export const WIN_SECTIONS = 4;
export const PANEL_TOP = 1.02;   // wall-protection sheet height

export const COL = {
  upper: '#EDEFEA', lower: '#C9DAD6', floor: '#B9C6C4', inlay: '#7FA6A3', teal: '#2F8F8B', wood: '#D9B78C',
  dark: '#3A4247', steel: '#C4CACC', white: '#F1F3F0', frame: '#E9ECEA', cap: '#51666b', outer: '#4b5c61',
};
