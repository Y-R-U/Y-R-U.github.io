import { BASES, RARITY, SET_COLOR } from '../data/items.js';
import { AURA } from '../data/progress.js';
import { itemPal, slotOf } from '../meta/items.js';
import { WEAPON, HELM, CHEST, DEFAULT_PAL, ramp, hood, cloak, halo, beam, GRIP } from './gearmodels.js';

// Gear made visible: the hero's worn look, and loot lying in the street. Parts are built the first time they are needed,
// once per actor batch (the hero and his depth twin keep separate batches).
const DEF_CLOAK = ['23243a', '3e4058', '17172a'];
export function partFor(it) {
  const b = BASES[it.base], slot = b.slot, pal = itemPal(it) || DEFAULT_PAL[b.model] || null, glow = it.u || it.set ? pal?.[2] : it.r >= 2 ? RARITY[it.r].color : null;
  if (slot === 'weapon') { const p = pal || DEFAULT_PAL.sword, q = glow ? [p[0], p[1], glow] : p; return { key: `w.${b.model}.${q.join('')}`, build: () => WEAPON[b.model](ramp(q), GRIP) }; }
  if (slot === 'helm') { const q = glow ? [pal[0], pal[1], glow] : pal; return { key: `h.${b.model}.${q.join('')}`, build: () => HELM[b.model](ramp(q)) }; }
  if (slot === 'chest') { const q = glow ? [pal[0], pal[1], glow] : pal; return { key: `c.${b.model}.${q.join('')}`, build: () => CHEST[b.model](ramp(q)) }; }
  if (slot === 'cloak') return { key: `k.${b.model}.${pal.join('')}`, cloak: true, shape: b.model, pal };
  return null;
}
export function ensure(actors, key, build) {
  const have = actors.parts.has(key); if (!have) { const { vox, pivot } = build(); actors.definePart(key, vox, { pivot }); } return key;
}
// look = { weapon, helm, chest, cloak } items (or null) + rank
export function lookOf(meta, equippedItems) {
  const o = { rank: meta.asc.rank }; for (const it of equippedItems) { const s = slotOf(it); if (s === 'weapon' || s === 'helm' || s === 'chest' || s === 'cloak') o[s] = it; } return o;
}
// Puts the look on an actor (and its twin batch). Returns the cloak id the glint cycle should use.
export function wear(hero, batches, look) {
  const def = (key, build) => { for (const A of batches) ensure(A, key, build); return key; };
  const w = look.weapon && partFor(look.weapon); hero.setPart('weapon', w ? def(w.key, w.build) : 'sword.basic');
  const h = look.helm && partFor(look.helm); hero.setPart('helm', h ? def(h.key, h.build) : null);
  const c = look.chest && partFor(look.chest); hero.setPart('chest', c ? def(c.key, c.build) : null);
  let cloakId = 'hero.cloak';
  const k = look.cloak && partFor(look.cloak);
  if (k && k.pal.join() !== DEF_CLOAK.join() || k && k.shape !== 'hooded') {
    cloakId = k.key; def(k.key, () => cloak(k.shape, k.pal)); for (let g = 0; g < 3; g++) def(k.key + g, () => cloak(k.shape, k.pal, g));
    hero.setPart('hair', def('hood.' + k.pal.join(''), () => hood(k.pal)));
  } else hero.setPart('hair', 'hero.hair');
  hero.setPart('cloak', cloakId);
  const r = Math.min(look.rank || 0, AURA.length - 1); hero.setPart('halo', r ? def('halo.' + r, () => halo(AURA[r])) : null);
  return cloakId;
}

// ---- loot on the ground: the item itself, spinning, over a beam in its rarity colour ----
const RIG = { slots: { beam: { at: [0, 0, 0] }, item: { at: [0, 18, 0] } }, animate(J, s) { J.item.ry = s.time * 2.4; J.item.rz = s.lie || 0; J.item.y = Math.sin(s.time * 3) * 2 + s.lift; J.beam.s = s.beamS; J.item.s = s.itemS; } };
export function createLoot({ actors, lights }) {
  const views = new Map(), st = { x: 0, y: 0, z: 0, yaw: 0, time: 0, tilt: 0.5, smooth: true, lift: 0, beamS: 1, itemS: 1, lie: 0 };
  const colorOf = (it) => (it.set ? SET_COLOR : RARITY[it.r].color);
  function add(p) {
    const it = p.v, c = colorOf(it), part = partFor(it), key = part?.cloak ? ensure(actors, part.key, () => cloak(part.shape, part.pal)) : part ? ensure(actors, part.key, part.build) : ensure(actors, 'loot.box.' + c, () => ({ vox: smallBox(c), pivot: [3, 3, 3] }));
    const a = actors.spawn({ rig: RIG, parts: { beam: ensure(actors, 'beam.' + c, () => beam(c)), item: key } });
    const big = p.big || it.r >= 3, L = lights.add({ x: p.x, z: p.z, r: big ? 5 : 2.6, color: c, i: big ? 1.4 : 0.7, flicker: 0.05 });
    views.set(p.id, { a, L, big, lie: slotOf(it) === 'weapon' ? 0.6 : 0, born: -1 });
  }
  return {
    update(S, time) {
      for (const p of S.pickups) if (p.kind === 'item' && !views.has(p.id)) add(p);
      for (const [id, v] of views) {
        const p = S.pickups.find((q) => q.id === id);
        if (!p) { v.a.remove(); lights.remove(v.L); views.delete(id); continue; }
        const now = performance.now() / 1000; if (v.born < 0) v.born = now; const k = Math.min(1, (now - v.born) / 0.6);
        st.x = p.x; st.z = p.z; st.y = Math.max(0, p.y - 0.6); st.time = time + id; st.lift = p.pull ? 4 : 0; st.beamS = (p.pull ? 0.3 : v.big ? 1 : 0.45) * k; st.itemS = (v.big ? 0.8 : 0.6) * (0.4 + 0.6 * k); st.lie = v.lie; v.a.pose(st);
        lights.set(v.L, { x: p.x, z: p.z, i: (v.big ? 1.4 : 0.7) * (0.85 + 0.15 * Math.sin(time * 5)) });
      }
    },
    views,
    reset() { for (const v of views.values()) { v.a.remove(); lights.remove(v.L); } views.clear(); },
  };
}
import { Voxels, emis } from './model.js';
function smallBox(c) { const v = new Voxels(7, 7, 7); v.ball(3.5, 3.5, 3.5, 3.2, 3.2, 3.2, (x, y) => (y > 4 ? emis(c) : c), 2.2); return v; }
