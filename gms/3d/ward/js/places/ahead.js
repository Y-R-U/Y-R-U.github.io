// Grows the skin of a big creature between frames, before the creature itself is made. load: () => Promise of the function that makes the shape and keeps it
import { turn } from '../engine/turn.js';
export async function grown(load) { const [{ slowly }, make] = await Promise.all([import('../wildlife/flesh.js'), load()]); await turn(true); await slowly(make, turn); await turn(true); }
