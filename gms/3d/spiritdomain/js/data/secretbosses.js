import { MINIBOSSES } from './minibosses.js';

// Secret mini-bosses (js/data/secrets.js): a dimension's mini-boss or the Bailiff, recoloured (render/bestiary/index.js),
// tougher, quicker, and taught one move from somebody else. `secret` marks them for the codex; they never spawn by themselves.
const twist = (base, o) => {
  const moves = { ...base.moves, ...(o.borrow || {}) }, extra = Object.keys(o.borrow || {}).map((k) => [k, 2]);
  return { ...base, ...o, borrow: undefined, moves, secretBoss: true, hpK: (base.hpK || 1) * (o.hpK || 1.6), speed: (base.speed || 2.6) * (o.fast || 1.15),
    phases: base.phases.map((p, i) => ({ ...p, rest: p.rest * 0.85, moves: [...p.moves, ...(i ? extra : extra.slice(0, 1))] })) };
};
export function secretBosses(B) {
  const M = MINIBOSSES;
  return {
    sbDebt: twist(B.bailiff, { zone: 1, name: 'The Debt Collector', title: 'Final demand. Final.', body: 'sbDebt', borrow: { reel: M.lockkeeper.moves.reel } }),
    sbPlusOne: twist(M.doorman, { zone: 3, name: 'The Plus-One', title: 'Was on the list. Is not now', body: 'sbPlusOne', fast: 1.3, borrow: { seeds: M.topiary.moves.seeds } }),
    sbGuard: twist(M.stationmaster, { zone: 5, name: 'The Ghost Guard', title: 'Tickets, please', body: 'sbGuard', borrow: { lunge: M.topiary.moves.lunge } }),
    sbMatron: twist(M.matron, { zone: 7, name: 'Matron, After Hours', title: 'Lights out means lights out', body: 'sbMatron', borrow: { strobe: M.doorman.moves.strobe } }),
    sbTwin: twist(M.strongman, { zone: 8, name: 'The Strongman’s Twin', title: 'Lifts the other one', body: 'sbTwin', scale: 1.7, hpK: 1.9, fast: 1, borrow: { hammer: M.pourer.moves.hammer } }),
    sbCounter: twist(M.notary, { zone: 9, name: 'The Countersignatory', title: 'Every form needs two', body: 'sbCounter', borrow: { timetable: M.stationmaster.moves.timetable } }),
  };
}
