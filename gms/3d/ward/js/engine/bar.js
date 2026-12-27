// The bar over a place that is being made ready. It counts the steps that are done; how long each takes is remembered per place, and between two steps the bar
// goes on at the pace of this visit, but never past the next one. The browser moves it by itself, so it also moves while the processor is busy.
const KEY = 'ward.pace', FIRST = { leave: 30, rooms: 350, things: 180, light: 300, ready: 700, seen: 120, people: 700, grown: 900, finished: 500, open: 700, settled: 150 };
let all = null; const read = () => { if (!all) { try { all = JSON.parse(localStorage.getItem(KEY)); } catch { /* start afresh */ } if (!all || typeof all !== 'object') all = {}; } return all; };
export function createBar(boot) {
  let id = '', plan = [], took = {}, i = 0, t0 = 0, at0 = 0, sum = 1, done = 0, text = '';
  const now = () => performance.now();
  // to: the share of the way to the next step; there it waits
  function move() { const pace = done > 40 ? Math.min(20, Math.max(0.2, (now() - t0) / done)) : 1, next = plan[i]; if (next) boot.step(text, (done + next[1] * 0.93) / sum, next[1] * pace * 1.35); }
  return {
    start(place) { const p = { ...FIRST, ...read()[place] }; id = place; plan = Object.keys(FIRST).map(k => [k, Math.max(8, +p[k] || 8)]); sum = plan.reduce((s, q) => s + q[1], 0); i = done = 0; took = {}; text = ''; t0 = at0 = now(); move(); },
    say(words) { if (words && words !== text) { text = words; boot.words(text); } },
    // this step is through, and with it all before it
    reach(name) { const n = plan.findIndex(q => q[0] === name); if (n < i) return; took[name] = now() - at0; at0 = now(); while (i <= n) done += plan[i++][1]; move(); },
    end() { const was = read()[id], o = {}; for (const [k] of plan) if (took[k] !== undefined) o[k] = Math.round(was?.[k] ? (was[k] + took[k]) / 2 : took[k]); all[id] = o; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* not kept */ } },
  };
}
