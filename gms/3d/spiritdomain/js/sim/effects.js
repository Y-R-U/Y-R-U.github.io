import { BOONS, BOON_IDS, FUSIONS } from '../data/boons.js';
import { RELICS } from '../data/relics.js';
import { SKILLS } from '../data/skills.js';
import { computeStats, autoAttributes } from './stats.js';

// Everything that changes the rules is a source: { id, kind:'boon'|'gear'|'relic'|'title'..., def, v, m }. def has any of
//   mods(v) -> stat mods, on:{hook}, mul(W, ctx, v, m), and named flags such as burn/bleed/freeze (v) -> value.
// W.addSource(def, v, id, kind) plugs in gear uniques, set bonuses and relics; W.refresh() rebuilds stats and hook lists.
const HOOKS = ['hit', 'kill', 'swing', 'dash', 'dashEnd', 'hurt', 'skill', 'mote', 'wave', 'tick'];
const FLAGS = ['burn', 'bleed', 'freeze', 'hoar', 'lastStand', 'orbit', 'tithe', 'orbStart', 'rerolls'];

export function installEffects(W, loadout) {
  const { S, P, R } = W; let hooks = {}, muls = [], flags = {}, base = [];
  W.sources = []; W.buffs = {};
  W.refresh = () => {
    const mods = base.slice(); hooks = {}; muls = []; flags = {}; for (const h of HOOKS) hooks[h] = [];
    for (const s of W.sources) {
      const d = s.def; if (d.mods) mods.push({ mods: typeof d.mods === 'function' ? d.mods(s.v) : d.mods });
      for (const h in d.on || {}) hooks[h].push(s); if (d.mul) muls.push(s);
      for (const f of FLAGS) if (d[f] !== undefined) flags[f] = typeof d[f] === 'function' ? d[f](s.v) : d[f];
    }
    for (const k in W.buffs) mods.push({ mods: W.buffs[k] });
    const full = W.st ? P.hp / W.st.maxHp : 1, old = W.st?.maxHp;
    const A = loadout.attributes; W.st = S.stats = computeStats({ attributes: typeof A === 'function' ? A(P.level) : A || autoAttributes(P.level), sources: mods, weapon: P.weapon });
    if (old && W.st.maxHp > old) P.hp = Math.min(W.st.maxHp, W.st.maxHp * full);
  };
  W.flag = (k, d) => flags[k] ?? d;
  W.fire = (h, ctx) => { const L = hooks[h]; for (let i = 0; i < L.length; i++) L[i].def.on[h](W, ctx, L[i].v, L[i].m); };
  W.mult = (ctx) => { let k = 1; for (let i = 0; i < muls.length; i++) k *= muls[i].def.mul(W, ctx, muls[i].v, muls[i].m); return k; };
  W.buff = (id, mods) => { if (mods) W.buffs[id] = mods; else delete W.buffs[id]; W.refresh(); };
  W.addSource = (def, v = 1, id = '', kind = 'gear') => { W.sources.push({ id, kind, def, v, m: {} }); W.refresh(); };
  W.boon = (id) => W.sources.find((s) => s.kind === 'boon' && s.id === id);
  W.takeBoon = (id, tier) => {
    const d = BOONS[id], has = W.boon(id); tier = Math.max(0, Math.min(3, tier));
    if (has) { has.tier = Math.max(tier, Math.min(3, has.tier + 1)); has.v = d.v[has.tier]; } else W.sources.push({ id, kind: 'boon', def: d, v: d.v[tier], m: {}, tier });
    W.refresh(); d.take?.(W, d.v[tier]); S.run.boons = W.sources.filter((s) => s.kind === 'boon').map((s) => ({ id: s.id, tier: s.tier })); W.emit({ t: 'boon', id, tier, fusion: !!d.need });
  };

  // Offers: three different boons. A fusion whose two halves you hold nearly always shows up.
  const roll = () => { const l = W.st.luck + S.stage * 0.03, r = R() - l; return r < 0.03 ? 3 : r < 0.15 ? 2 : r < 0.43 ? 1 : 0; };
  W.makeOffer = (min = 0) => {
    const out = [], fus = FUSIONS.filter((f) => !W.boon(f) && BOONS[f].need.every((n) => W.boon(n)));
    if (fus.length && R.chance(0.75)) out.push({ id: R.pick(fus), tier: 3 });
    let guard = 0;
    while (out.length < 3 && guard++ < 200) {
      const id = R.pick(BOON_IDS), d = BOONS[id]; if (d.need || out.some((o) => o.id === id)) continue; const has = W.boon(id); if (has && has.tier >= 3) continue; if (d.wants && !W.sources.some((q) => q.def.applies === d.wants)) continue;
      // Lean a little towards finishing a fusion that is already half built.
      if (!has && R.chance(0.35) && !FUSIONS.some((f) => BOONS[f].need.includes(id) && BOONS[f].need.some((n) => n !== id && W.boon(n)))) continue;
      out.push({ id, tier: has ? Math.max(has.tier + 1, 0) : Math.max(min, roll()), up: !!has });
    }
    return out;
  };

  // Change what is worn mid-run (the equipment screen). Gear and set sources are swapped; boons and relics stay.
  W.setGear = (gear, weapon, sets) => {
    W.sources = W.sources.filter((s) => s.kind !== 'gear' && s.kind !== 'set'); base = []; for (const g of gear || []) take(g);
    for (const t of sets || []) if (t.kind === 'set') W.sources.push({ id: t.id, kind: 'set', def: t.def, v: t.v ?? 1, m: {} });
    if (weapon) P.weapon = weapon; P.swing = null; if (P.action === 'slash') { P.action = 'idle'; P.t = 0; P.dur = 0; } W.refresh(); P.hp = Math.min(P.hp, W.st.maxHp);
  };
  W.recast = (id) => SKILLS[id]?.cast(W);
  const take = (g) => { if (g.mods) base.push({ mods: g.mods }); for (const e of g.effects || []) W.sources.push({ id: g.id, kind: 'gear', def: e, v: e.v ?? 1, m: {} }); };
  for (const g of loadout.gear || []) take(g);
  for (const t of loadout.sources || []) W.sources.push({ id: t.id, kind: t.kind || 'other', def: t.def, v: t.v ?? 1, m: {} });
  for (const id of loadout.relics || []) if (RELICS[id]) W.sources.push({ id, kind: 'relic', def: RELICS[id], v: 1, m: {} });
  for (const b of loadout.boons || []) if (BOONS[b.id]) W.sources.push({ id: b.id, kind: 'boon', def: BOONS[b.id], v: BOONS[b.id].v[b.tier], m: {}, tier: b.tier });
  S.run.boons = (loadout.boons || []).map((b) => ({ ...b }));
  W.refresh(); P.hp = W.st.maxHp;
}
