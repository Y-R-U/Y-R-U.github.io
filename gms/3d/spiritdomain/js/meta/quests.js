import { QUESTS, questsOf } from '../data/quests.js';
import { SURVIVOR, ROLE } from '../data/survivors.js';
import { SECRET } from '../data/secrets.js';
import { checkTitles } from './meta.js';

// Survivors and their quests. Pure; main.js feeds it sim events and saves.
export const hasPerson = (m, id) => m.survivors.includes(id);
export const hasService = (m, role) => !ROLE[role] || m.survivors.includes(ROLE[role]);
export function rescue(m, id) { if (!SURVIVOR[id] || m.survivors.includes(id)) return null; m.survivors.push(id); checkTitles(m); return SURVIVOR[id]; }

export function questState(m, q) {
  const done = m.quests.done.includes(q.id), need = q.type === 'kill' || q.type === 'elite' || q.type === 'secret' ? q.n : 1;
  const prog = q.type === 'secret' ? m.secrets.filter((id) => SECRET[id]?.dim === q.dim).length : m.quests.prog[q.id] || 0;
  return { locked: !m.survivors.includes(q.giver), done, prog: done ? need : Math.min(prog, need), need };
}
export function payQuest(m, q) {
  if (m.quests.done.includes(q.id)) return null; m.quests.done.push(q.id); delete m.quests.prog[q.id];
  const r = q.reward; m.coins += r.coins || 0; m.potions += r.potions || 0; m.anchors = Math.min(3, m.anchors + (r.anchors || 0));
  for (const k of ['ash', 'ember', 'glass']) m.mats[k] += r[k] || 0;
  return q;
}
export const rewardText = (r) => [r.coins && `${r.coins} coins`, r.potions && `${r.potions} Mending Draught`, r.anchors && `${r.anchors} Soul Anchor`, r.ash && `${r.ash} ash`, r.ember && `${r.ember} ember`, r.glass && `${r.glass} glass`].filter(Boolean).join(', ');

// One sim event in dimension ctx.zone. ctx = { zone, time, anchored, endless }. Returns the quests it finished.
export function questEvent(m, e, ctx) {
  if (ctx.endless || !(e.t === 'kill' || e.t === 'domainSettled' || e.t === 'complete' || e.t === 'secret' || e.t === 'secretWon' || e.t === 'check')) return [];
  const out = [];
  for (const q of questsOf(ctx.zone)) {
    if (m.quests.done.includes(q.id) || !m.survivors.includes(q.giver)) continue;
    const p = m.quests.prog;
    if (q.type === 'kill' && e.t === 'kill' && e.kind === q.kind) p[q.id] = (p[q.id] || 0) + 1;
    else if (q.type === 'elite' && e.t === 'kill' && e.elite) p[q.id] = (p[q.id] || 0) + 1;
    else if (q.type === 'rush' && e.t === 'domainSettled' && e.stage >= q.stage && ctx.time <= q.secs) p[q.id] = 1;
    else if (q.type === 'clean' && e.t === 'complete' && !ctx.anchored) p[q.id] = 1;
    const s = questState(m, q); if (s.prog >= s.need) out.push(payQuest(m, q));
  }
  return out;
}
// Quests already met when their giver arrives (a secret found before), paid on the spot.
export const questCheck = (m, zone) => questEvent(m, { t: 'check' }, { zone });
export const openQuests = (m) => QUESTS.filter((q) => m.survivors.includes(q.giver) && !m.quests.done.includes(q.id));
