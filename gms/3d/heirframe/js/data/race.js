// Sandbox S12: Portside cargo-lane time trial. One lap through the container yard; NPC lap times are multiples of `ref`
// (a clean base-frame lap). Fee and purse scale with level like contract pay; tuned in tools/sim/race.mjs.
export const RACE = {
  district: 'portside', level: 18, fee: 10, growth: 1.09, ref: 52, minLap: 0.6, overhead: 30,
  kiosk: { x: 0, z: -37, rot: 0 }, start: { x: 8, z: -41, yaw: -Math.PI / 2 },
  cps: [[-25, -41], [-47, -33], [-47, -12], [-47, 0], [0, 0], [30, 0], [30, -24], [8, -41]],
  purse: [3.4, 2.3, 1.6, 1.1],
  ghostHz: 10,
};
export const RIVALS = [
  { name: 'Vex', frame: 'Wisp Mk IV', k: 0.86 }, { name: 'Glint', frame: 'Longarm Mk III', k: 0.92 }, { name: 'Two-Step', frame: 'Courier special', k: 0.98 },
  { name: 'Nines', frame: 'Bulwark Mk II', k: 1.04 }, { name: 'Bolt-9', frame: 'Dock loader', k: 1.12 }, { name: 'Old Rusty', frame: 'HireFrame R-1', k: 1.24 },
];
export const raceFee = (lv) => Math.round(RACE.fee * Math.pow(RACE.growth, Math.max(0, lv - 1)));
