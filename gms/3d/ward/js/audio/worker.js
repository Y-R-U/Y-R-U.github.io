// Makes the sounds away from the game's own thread, most wanted first.
import { render } from './sounds.js';
onmessage = async ({ data: list }) => { for (const [n, i] of list) { const r = render(n, i); postMessage({ n, i, ...r }, [r.data.buffer]); await null; } postMessage({ end: true }); };
