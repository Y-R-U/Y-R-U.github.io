// Body drift (H2): a gentle, reversible condition 0 (rested) .. 1 (wasting) for the human lying in the rig.
// Linked minutes push it up, minutes spent unlinked (in the room, asleep) bring it down three times as fast, so it holds steady
// at 18 h linked per game day. Fully linked round the clock it takes DRIFT_DAYS game days to reach 1. No gameplay effect.
export const DRIFT_DAYS = 25;
export const DRIFT_RATE = 1 / (DRIFT_DAYS * 1440);
export const REST_MUL = 3;

export function driftStep(drift, linkedMin, restMin = 0) {
  const d = (+drift || 0) + Math.max(0, linkedMin) * DRIFT_RATE - Math.max(0, restMin) * DRIFT_RATE * REST_MUL;
  return Math.min(1, Math.max(0, d));
}

export function driftLabel(d) {
  return d < 0.2 ? 'rested' : d < 0.55 ? 'pale' : 'wasting';
}

const cl = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 100) / 100;
// The saved look nudged toward the Lock-in archetype: pallor, eye bags, hollow cheeks, less weight and muscle, a slump.
export function driftLook(look, d) {
  if (!look || !(d > 0.001)) return look;
  const o = JSON.parse(JSON.stringify(look)), B = o.body || (o.body = {}), F = o.face || (o.face = {}), S = o.skin || (o.skin = {});
  B.weight = cl((B.weight || 0) - 0.55 * d);
  B.muscle = cl((B.muscle || 0) - 0.6 * d);
  B.firmness = cl((B.firmness || 0) - 0.5 * d);
  B.butt = cl((B.butt || 0) - 0.3 * d);
  F.eye_bags = cl((F.eye_bags || 0) + 0.8 * d);
  F.cheek_hollow = cl((F.cheek_hollow || 0) - 0.7 * d);
  F.cheeks = cl((F.cheeks || 0) - 0.5 * d);
  S.pallor = Math.min(1, Math.max(0, (S.pallor || 0) + 0.7 * d));
  S.shadows = Math.min(1, Math.max(0, (S.shadows || 0) + 0.75 * d));
  o.posture = cl((o.posture || 0) - 0.8 * d);
  return o;
}
