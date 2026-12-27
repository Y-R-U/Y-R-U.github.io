// People who are not needed any more in a place that is kept: whoever wants the same person there again gets them back, dressed and lit.
let home = new Map();
export const pool = {
  key: (...a) => JSON.stringify(a, (k, v) => typeof v === 'function' ? String(v).length : k === 'turn' ? undefined : v),
  take(key) { const l = home.get(key); return l?.pop() || null; },
  // end(): lets go of them for good
  put(key, it, end) { (home.get(key) || home.set(key, []).get(key)).push(Object.assign(it, { end })); },
  // the one standing up again: nothing left of what they were doing
  fresh(p) { p.move?.hush?.(); p.setPose?.('stand', undefined, true); p.look?.(null); p.mouth?.(0); p.lids?.(0); p.setOpacity(1); p.object.visible = true; p.object.rotation.set(0, 0, 0); p.object.scale.setScalar(1); p.move?.snap?.(); },
  pack() { const h = home; home = new Map(); return h; }, unpack(h) { home = h; }, empty(h = home) { for (const l of h.values()) l.forEach(i => i.end()); h.clear(); },
  get all() { return [...home.values()].flat(); },
};
