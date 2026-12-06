// Sandbox contract kiosk (docs/SANDBOX.md §3, S8): post jobs, NPC riders run them for a cut. Tuned in tools/sim/bots.mjs.
// Gate: Trusted (rep 50) with any faction, the same bar as Trusted-only market stock.
export const KIOSK_REP = 50;

// cost: lease (L0) or upgrade price · upkeep: cr per game day · pull: how fast riders pick jobs up
export const KIOSK_LEVELS = [
  { name: 'Street stall', cost: 2000, upkeep: 60, slots: 2, tiers: ['street'], pull: 1, level: 1 },
  { name: 'Contract kiosk', cost: 6500, upkeep: 130, slots: 3, tiers: ['street', 'pro'], pull: 1.15, level: 12 },
  { name: 'Dispatch booth', cost: 15000, upkeep: 240, slots: 4, tiers: ['street', 'pro', 'elite'], pull: 1.3, level: 15 },
  { name: 'Rider hub', cost: 32000, upkeep: 480, slots: 6, tiers: ['street', 'pro', 'elite'], pull: 1.4, level: 18 },
];

// value: [min, max] the client pays the job · wait: game min to pick up at pull 1 · run: game min on the job
// fail: base chance · rep: kiosk standing [success, fail]
export const KIOSK_TIERS = {
  street: { name: 'Street', value: [130, 190], wait: 60, run: 120, fail: 0.06, rep: [1, -5] },
  pro: { name: 'Pro', value: [320, 440], wait: 90, run: 180, fail: 0.1, rep: [2, -8] },
  elite: { name: 'Elite', value: [700, 920], wait: 120, run: 240, fail: 0.15, rep: [3, -12] },
};

// commission: the client pays the rider, you keep a slice. sourced: you buy the lead up front and keep more, but a fail loses the fee.
export const KIOSK_MODES = {
  commission: { name: 'Commission', fee: 0, keep: 0.13 },
  sourced: { name: 'Sourced', fee: 0.35, keep: 0.55 },
};

export const KIOSK_STANDING0 = 40;
export const KIOSK_POOL = 5;
export const KIOSK_AWAY_CAP = 360;
export const KIOSK_JOBS = [
  ['Parcel run', 'freehaul'], ['Repo pickup', 'nexus'], ['Escort a client', 'concord'], ['Pest sweep', 'freehaul'], ['Data drop', 'unlinked'],
  ['Freight haul', 'freehaul'], ['Night watch', 'concord'], ['Debt collection', 'syndicate'], ['Courier relay', 'nexus'], ['Signal fix', 'unlinked'],
];
export const KIOSK_CLIENTS = ['Mo Abara', 'Tilde Varga', 'Quill & Sons', 'Harbour Desk', 'Sela Okonkwo', 'Bright Ninth', 'Rusk Lane Co-op', 'Ivo Marr', 'Pell Freight', 'Nadia Coors'];
export const KIOSK_RIDERS = ['Vix', 'Okoro', 'Lune', 'Bram', 'Sasha', 'Teo', 'Ren', 'Marlo', 'Kit', 'Ada', 'Hollis', 'Juni'];
