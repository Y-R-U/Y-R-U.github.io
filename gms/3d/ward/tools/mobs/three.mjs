// lets the bake use the game's own geometry helpers in Node
import { registerHooks } from 'node:module';
const at = new URL('../../../../lib/three/0.160.0/three.module.js', import.meta.url).href;
registerHooks({ resolve: (s, c, next) => s === 'three' ? { url: at, shortCircuit: true } : next(s, c) });
