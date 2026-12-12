import { Surface } from '../render/px.js';
import { toURL, iconURL } from './pix.js';
import { BASES, RARITY, SET_COLOR, SLOT_NAME } from '../data/items.js';
import { describe, itemPal, itemColor, slotOf } from '../meta/items.js';
import { partFor } from '../render/gear.js';
import { cloak as cloakVox, mix } from '../render/gearmodels.js';

// Item icons painted from the item's own voxels (weapons turned 45 degrees, armour face-on), or, for the small things
// without a model (gloves, boots, rings, amulets), from a pixel template in the item's palette. 32x32, 1px ink outline.
const N = 32, cache = new Map();
const TPL = {
  glove: '....oo.oo.../...o##o##o.../...o##o##o.o./.o.o##o##oo#./o#oo#####o#./o##o######+./.o########+./..#######+../..######+.../..o####+..../..o###++..../..++++++....',
  boot: '...oooo...../...o##+...../...o##+...../...o##+...../...o##+...../...o###+..../...o####oo../..o########o/..o########+/..++++++++++/..++.++.+++./............',
  ring: '....oo#o..../...o#oo#+.../....#++#..../..oo####oo../.oo......o#./o#........#+/#..........+/#+........++/.#+......++./..++....++../...++++++.../............',
  amulet: 'o..........o/.o........o./..o......o../...o....o.../....o..o..../.....oo...../....o##o..../...o####+.../...o#oo#+.../...o####+.../....+##+..../.....++.....',
};
// Armour seen from a little above the front (painter's order), so caps and coats read as solid things, not a strip.
function oblique(vox) {
  const W = vox.w, H = vox.h, D = vox.d, OH = H + Math.ceil(D * 0.5), img = new Array(W * OH).fill(-1);
  for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = vox.get(x, y, z); if (c < 0) continue; const top = vox.get(x, y + 1, z) < 0, row = H - 1 - y + Math.round(z * 0.5);
    for (const r of top ? [row - 1, row] : [row]) if (r >= 0 && r < OH) img[r * W + x] = (c & 0xffffff) | (top && r === row - 1 ? 1 << 25 : 0);
  }
  return { w: W, h: OH, img };
}
function voxImage(vox, rotate) {
  let W = vox.w, H = vox.h, img;
  if (!rotate) ({ w: W, h: H, img } = oblique(vox));
  else {
    img = new Array(W * H).fill(-1);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let z = vox.d - 1; z >= 0; z--) { const c = vox.get(x, y, z); if (c >= 0) { const top = vox.get(x, y + 1, z) < 0; img[(H - 1 - y) * W + x] = (c & 0xffffff) | (top ? 1 << 25 : 0) | (c >= 0x1000000 ? 1 << 26 : 0); break; } }
  }
  const s = new Surface(N, N), at = (u, v) => { const i = Math.floor(v) * W + Math.floor(u); return u < 0 || v < 0 || u >= W || v >= H ? -1 : img[i]; };
  const hex = (c) => (c & 0xffffff).toString(16).padStart(6, '0');
  // scale so the longest side fits; rotation 45 degrees puts the tip in the top right
  const diag = rotate ? (W + H) * 0.7071 : Math.max(W, H), k = diag / (N - 4), cx = W / 2, cy = H / 2, ca = Math.SQRT1_2, sa = Math.SQRT1_2;
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
    let hit = -1; for (const [ou, ov] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
      let dx = (u + ou - N / 2) * k, dy = (v + ov - N / 2) * k; if (rotate) { const rx = dx * ca + dy * sa, ry = -dx * sa + dy * ca; dx = rx; dy = ry; }
      const c = at(cx + dx, cy + dy); if (c >= 0) { hit = c; break; }
    }
    if (hit >= 0) { let c = hex(hit); if (hit & (1 << 25)) c = mix(c, 'ffffff', 0.18); s.set(u, v, c); }
  }
  return outline(s);
}
function outline(s) { const o = new Surface(N, N); o.d.set(s.d); const a = (x, y) => x >= 0 && y >= 0 && x < N && y < N && s.d[(y * N + x) * 4 + 3] > 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) o.set(x, y, '0c0618'); return o; }
function tplImage(name, pal) {
  const rows = TPL[name].split('/'), s = new Surface(N, N), P = { '#': pal[0], '+': pal[1], o: mix(pal[0], 'ffffff', 0.5) }, K = 2, ox = 4, oy = 4;
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const c = P[rows[y][x]]; if (c) s.rect(ox + x * K, oy + y * K, K, K, c); }
  if (name === 'ring' || name === 'amulet') s.rect(ox + 5 * K, oy + (name === 'ring' ? 0 : 7) * K + 2, K * 2, K, pal[2] || 'ffffff');
  return outline(s);
}
export function itemIconURL(it) {
  const p = partFor(it), b = BASES[it.base], key = p ? p.key : `t.${b.model}.${(itemPal(it) || []).join('')}.${it.r}`;
  let u = cache.get(key); if (u) return u;
  let s;
  if (p && p.cloak) s = voxImage(cloakVox(p.shape, p.pal, 0).vox, false);
  else if (p) s = voxImage(p.build().vox, slotOf(it) === 'weapon');
  else { const pal = itemPal(it) || ['c8c0d8', '6c6490', 'ffffff']; s = tplImage(b.model, it.r >= 2 && !it.u && !it.set ? [pal[0], pal[1], RARITY[it.r].color] : pal); }
  u = toURL(s); cache.set(key, u); return u;
}
export const itemIcon = (it, cls = '') => `<i class="iic ${cls}" style="background-image:url(${itemIconURL(it)})"></i>`;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
// The tooltip: name in rarity colour, type, stats, the unique line, set pieces (owned ones lit), and a compare block.
export function tooltip(it, { worn = null, owned = [], diff = null, price = null, note = '' } = {}) {
  const d = describe(it), c = itemColor(it);
  const set = d.set ? `<div class="tset"><b style="color:#${SET_COLOR}">${esc(d.set.name)}</b>${d.set.pieces.map((n) => `<span class="${owned.includes(n) ? 'on' : ''}">${esc(n)}</span>`).join('')}<em>2: ${esc(d.set.two)}</em><em>4: ${esc(d.set.four)}</em></div>` : '';
  const cmp = diff && diff.length ? `<div class="tcmp"><em>${worn ? 'Instead of what you wear:' : 'Wearing it:'}</em>${diff.map(([n, v, good]) => `<span class="${good ? 'up' : 'dn'}">${good ? '▲' : '▼'} ${esc(n)} ${v}</span>`).join('')}</div>` : diff ? '<div class="tcmp"><em>No change to your numbers.</em></div>' : '';
  return `<div class="tip" style="--rc:#${c}"><div class="th">${itemIcon(it, 'big')}<span><b style="color:#${c}">${esc(d.name)}</b><em>${d.rarity} ${SLOT_NAME[d.slot].toLowerCase()} · item level ${d.ilvl}</em><em class="ty">${esc(d.type)}</em></span></div>
    <ul>${d.implicit.map((t) => `<li class="imp">${esc(t)}</li>`).join('')}${d.affixes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>${d.effect ? `<p class="ueff">${esc(d.effect)}</p>` : ''}${set}${cmp}
    ${it.bound || it.lock ? `<p class="tflags">${it.bound ? 'Bound: survives ascension. ' : ''}${it.lock ? 'Locked.' : ''}</p>` : ''}${note ? `<p class="tnote">${note}</p>` : ''}${price !== null ? `<p class="tprice">${price}</p>` : ''}</div>`;
}
export const rarityColor = (it) => itemColor(it);
export { iconURL };
