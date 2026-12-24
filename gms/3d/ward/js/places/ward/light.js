// The ward keeps its own finer bake (js/room). Its results live in shared uniforms, so leaving has to empty them again.
import { setupLighting } from '../../room/index.js';
import { U } from '../../room/shading.js';
const HOLD = ['wVolA', 'wVolB', 'wFloorLM', 'wWallLM', 'wKeyMap', 'wPlMap', 'wMirror'], empty = Object.fromEntries(HOLD.map(k => [k, U[k].value]));
export const PASSES = { low: 96, medium: 160, high: 256, ultra: 448 };
export function setupWardLight(o) { const l = setupLighting(o); return { ...l, dispose() { l.backdrop.dispose(); for (const k of HOLD) U[k].value = empty[k]; o.scene.onBeforeRender = () => {}; } }; }
