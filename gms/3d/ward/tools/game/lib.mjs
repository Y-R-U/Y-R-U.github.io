// Shared by the tests here. A finger is a finger: every touch goes through Chrome's own input, several at once if need be.
import fs from 'node:fs';
import { open } from '../spells/cdp.mjs';
import os from 'node:os'; import path from 'node:path';
const DROP = path.join(os.tmpdir(), 'ward-tests');      // pictures nobody asked for go here, never into the game's folder
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export async function player({ port = '9244', out = DROP, query = '', size = [390, 844], keep = false }) {
  if (out === '.') out = DROP; fs.mkdirSync(out, { recursive: true }); let fails = 0; const p = await open(port, `index.html?${query}`, size), pts = new Map();
  const ok = (name, c, info = '') => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', name, info === '' ? '' : typeof info === 'string' ? info : JSON.stringify(info)); return c; };
  const list = () => [...pts].map(([id, [x, y]]) => ({ id, x, y })), touch = (type, touchPoints) => p.send('Input.dispatchTouchEvent', { type, touchPoints });
  const down = (id, x, y) => { pts.set(id, [x, y]); return touch('touchStart', list()); }, move = (id, x, y) => { pts.set(id, [x, y]); return touch('touchMove', list()); };
  const up = async id => { const q = pts.get(id); pts.delete(id); return q && touch('touchEnd', [{ id, x: q[0], y: q[1] }]); };      // Chrome lifts the points that are listed
  const mid = async sel => { const r = await p.ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e||e.closest('[hidden]'))return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height]})()`); return r; };
  const press = async (sel, ms = 60, id = 7) => { const m = await mid(sel); if (!m) return false; await down(id, m[0], m[1]); await sleep(ms); await up(id); return true; };
  const until = async (expr, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await p.ev(expr); if (v) return v; await sleep(60); } return null; };
  const shot = async name => fs.writeFileSync(`${out}/${name}.png`, await p.shot());
  const reload = async q => { await p.send('Page.navigate', { url: `http://127.0.0.1:${process.env.PORT || 8815}/gms/3d/ward/index.html?${q}` }); await sleep(600); const r = await until('window.__ready===true', 45000); await open1(q); return r; };
  const end = async () => { ok('no errors on the page', !p.errors.length, p.errors.slice(0, 4).map(e => String(e).slice(0, 300))); if (!keep) await p.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0); };
  // tests that play without the story have every button from the start; `locks` in the query leaves them as a new player has them
  const open1 = async q => { if (/npc=|story=off/.test(q) && !/locks/.test(q)) await until('!!(window.__ward&&__ward.game)', 45000) && await p.ev("__ward.game.unlock('all')"); }; await open1(query);
  return { ...p, ok, down, move, up, mid, press, until, shot, reload, end };
}
