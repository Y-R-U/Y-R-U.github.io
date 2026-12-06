// Sandbox worker bots (docs/SANDBOX.md §3, S4). Bots run low-tier contracts over game time; numbers tuned in tools/sim/bots.mjs.
// job: game minutes per job · pay: cr per job · brk: breakdown chance per job · fix: [repair cr, game minutes down]
export const BOT_MODELS = [
  { id: 'skitter', name: 'Skitter C-1', kind: 'Courier bot', level: 2, price: 700, job: 150, pay: 14, brk: 0.08, fix: [30, 150],
    desc: 'A knee-high parcel runner. Slow, cheap, cheerful.', color: '#ff9a3c' },
  { id: 'dash', name: 'Dash R-2', kind: 'Runner bot', level: 5, price: 1900, job: 150, pay: 34, brk: 0.06, fix: [70, 180],
    desc: 'Long legs, good sense of direction. Takes the cross-district runs.', color: '#4fd6ff' },
  { id: 'mule', name: 'Mule H-3', kind: 'Hauler bot', level: 10, price: 4400, job: 240, pay: 72, brk: 0.05, fix: [160, 240],
    desc: 'Hauls freight crates for the Portside brokers. Built like a fridge.', color: '#c9a2ff' },
];
export const BOT_MODEL = Object.fromEntries(BOT_MODELS.map((m) => [m.id, m]));

// per-bot upgrades, 3 levels each; cost = model price × step
export const BOT_UPGRADES = {
  spd: { name: 'Speed', desc: 'Faster jobs', steps: [0.3, 0.55, 0.9], per: 0.1 },
  rel: { name: 'Reliability', desc: 'Fewer breakdowns', steps: [0.25, 0.45, 0.75], per: 0.25 },
};
// home bot dock: how many bots you can keep
export const BOT_DOCK = [
  { slots: 2, cost: 0, level: 1, name: 'Wall hooks' },
  { slots: 3, cost: 1200, level: 5, name: 'Charging dock' },
  { slots: 5, cost: 3600, level: 9, name: 'Twin dock rack' },
];
// while you're Unlinked or asleep, bots keep working only on the queue you built up while Linked (game minutes, capped)
export const BOT_AWAY_CAP = 360;
// "≈ cr a day" in the panels: a played day (07:00–23:00 Linked, then sleep on a full 6 h away queue) is about 20 h of work
export const BOT_DAY_HOURS = 20;
export const BOT_NAMES = ['Pip', 'Bolt', 'Nib', 'Tock', 'Moss', 'Rivet', 'Zed', 'Fizz', 'Doodle', 'Sprocket', 'Kip', 'Juno'];
