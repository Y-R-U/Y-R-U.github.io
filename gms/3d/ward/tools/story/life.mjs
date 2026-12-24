// node tools/story/life.mjs   a long day with Mum and Dad, without a browser: enough to say, nothing twice too soon, the right thing at the right time
import fs from 'node:fs';
import { createLife } from '../../js/story/home/life.js';
import { SCENES } from '../../js/story/home/scenes.js';
import { FEEL } from '../../js/story/feel.js';
const L = JSON.parse(fs.readFileSync(new URL('../../js/story/home/lines.json', import.meta.url))).scenes, lines = ['mum', 'dad'].flatMap(k => Object.entries(L[k]).map(([id, l]) => ({ id, ...l }))); let bad = 0; const ok = (n, c, i = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, i); };
ok('at least forty lines', lines.length >= 40, lines.length); const all = Object.assign({}, ...Object.values(L)), text = Object.values(all).map(l => l.text).join(' ');
ok('nothing explains the rules', !/\b(safe|safer|safety|score|points|level|trust|consequence|damage)\b/i.test(text), (text.match(/\b(safe|safer|safety|score|points|level|trust|consequence|damage)\b/gi) || []).join());
const life = createLife(lines), last = {}, seen = new Set(), holds = c => !/^(newkettle)$/.test(c); let soon = 0, n = 0, empty = 0, wrong = 0;
for (let t = 0; t < 3 * 3600; t += 20) { const who = t % 40 ? 'mum' : 'dad', tags = [['in'], ['in', 'kitchen'], ['yard', 'line'], ['yard', 'hedge']][(t / 200 | 0) % 4]; if (t % 300 === 0) life.happened(['broke:in', 'broke:yard', 'tidied', 'mended', 'episode'][(t / 300) % 5], t); const hot = life.news.at(-1), id = life.pick({ who, clock: t, tags, holds, tapped: t % 60 === 0 }); if (!id) { empty++; continue; } n++; if (last[id] !== undefined && t - last[id] < 2400 && t % 60) soon++; last[id] = t; seen.add(id); const l = all[id]; if (l.on.includes(':') && !(hot && t - hot.clock < 60)) wrong++; }
ok('nothing comes back within forty minutes unless asked for', !soon, soon); ok('events are only spoken of while they are fresh', !wrong, wrong); ok('nearly every line gets its turn', seen.size > lines.length * 0.85, `${seen.size} of ${lines.length}; ${n} said, ${empty} silences`);
const l2 = createLife(lines); l2.happened('broke:yard', 10); ok('a broken pot is what they speak of first', /_y/.test(l2.pick({ who: 'dad', clock: 12, tags: ['yard'] }))); ok('each of them only once', !/_y/.test(l2.pick({ who: 'dad', clock: 14, tags: ['yard'] }) || ''));
const used = JSON.stringify(SCENES), ids = [...used.matchAll(/"(?:say)":"(\w+)"/g)].map(m => m[1]); ok('every line in the scenes exists', ids.every(i => all[i] || i === 'a_door'), ids.filter(i => !all[i])); const feel = Object.keys(FEEL).filter(k => /^(um|ud|l|h|v|k|y|o|f|f2|p|w2)_/.test(k) && !all[k]); ok('every face belongs to a line', !feel.length, feel.join());
console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
