// Sandbox homes (docs/SANDBOX.md §4). Rent is per night; the deposit is paid once when you move in.
export const ROOM_TIERS = [
  { id: 'capsule', tier: 1, name: 'Capsule room', label: 'Lullaby Rest', place: 'Lullaby Rest · the Stacks', district: 'stacks', rent: 40, deposit: 0, level: 1,
    view: 'The Stacks pipe canyon, neon all night' },
  { id: 'studio', tier: 2, name: 'Stacks studio', label: 'Kessler Walk studio', place: 'Kessler Walk · the Stacks', district: 'stacks', rent: 75, deposit: 450, level: 3,
    view: 'Neon pipe canyon, rain on the glass' },
  { id: 'apartment', tier: 3, name: 'Brightline apartment', label: 'Brightline apartment', place: 'Brightline Boulevard', district: 'brightline', rent: 140, deposit: 1400, level: 6,
    view: 'Glass canyon, the monorail past the window' },
  { id: 'loft', tier: 4, name: 'Terraces cliff loft', label: 'Terraces loft', place: 'Cliff Walk · Verdant Terraces', district: 'terraces', rent: 280, deposit: 6000, level: 10,
    view: 'Green cliff terraces, a waterfall past the balcony' },
  { id: 'penthouse', tier: 5, name: 'Aurum penthouse', label: 'Aurum penthouse', place: 'Crown Tower · Aurum Plaza', district: 'aurum_plaza', rent: 520, deposit: 18000, level: 16,
    view: 'The gold plaza and the statue far below, sunsets' },
  { id: 'skysuite', tier: 6, name: 'Portside sky suite', label: 'Portside sky suite', place: 'Launch Tower 9 · Portside', district: 'portside', rent: 950, deposit: 48000, level: 24,
    view: 'Shuttles launching past the glass, cargo lanes far below' },
  { id: 'observatory', tier: 7, name: 'Starwell observatory', label: 'Starwell observatory', place: 'Starwell Spire · above the clouds', district: 'aurum_plaza', rent: 1600, deposit: 90000, level: 28, needs: 'story',
    view: 'A domed room above the clouds, a telescope, the whole night sky' },
];
export const ROOM_TIER = Object.fromEntries(ROOM_TIERS.map((t) => [t.id, t]));

// slot: one item shows per slot (the highest lv owned). Everything you own moves with you.
export const ROOM_ITEMS = [
  { id: 'liner', slot: 'bed', lv: 1, name: 'Memory-foam liner', cost: 90, desc: 'A real mattress in the pod. Your body thanks you.' },
  { id: 'rigbed', slot: 'bed', lv: 2, name: 'Rig-bed Duo', cost: 520, desc: 'Bed and link rig in one padded shell, with a reading light.' },
  { id: 'strings', slot: 'lights', lv: 1, name: 'Warm string lights', cost: 60, desc: 'Fairy bulbs along the ceiling. Instantly cosier.' },
  { id: 'neon', slot: 'lights', lv: 2, name: 'Neon sign: HOME', cost: 240, desc: 'Hand-bent pink neon over the bed.' },
  { id: 'cradle', slot: 'cradle', lv: 1, name: 'Chrome frame cradle', cost: 320, desc: 'A proper docking cradle with a charge halo for your frame.' },
  { id: 'shelf', slot: 'shelves', lv: 1, name: 'Wall shelves', cost: 110, desc: 'Books, a speaker, the little things from home.' },
  { id: 'pothos', slot: 'plant', lv: 1, name: 'Pothos in a tin', cost: 45, desc: 'Hard to kill. Grows toward the window.' },
  { id: 'monstera', slot: 'plant', lv: 2, name: 'Grow-lit monstera', cost: 190, desc: 'A big leafy plant under a soft violet grow lamp.' },
  { id: 'print', slot: 'art', lv: 1, name: 'Print: Halcyon at dusk', cost: 130, desc: 'A framed sunset over the Aurum spires.' },
  { id: 'aquarium', slot: 'art', lv: 2, name: 'Holo-aquarium', cost: 460, desc: 'A wall tank of glowing fish that never need feeding.' },
  { id: 'rug', slot: 'rug', lv: 1, name: 'Woven rug', cost: 70, desc: 'Something soft underfoot (well, under-frame).' },
  { id: 'blinds', slot: 'blinds', lv: 1, name: 'Smart blinds', cost: 150, desc: 'Half-drawn slats that throw striped light across the floor.' },
];
export const ROOM_ITEM = Object.fromEntries(ROOM_ITEMS.map((i) => [i.id, i]));

// highest-lv owned item per slot
export function roomLook(owned = []) {
  const out = {};
  for (const id of owned) { const it = ROOM_ITEM[id]; if (it && (!out[it.slot] || ROOM_ITEM[out[it.slot]].lv < it.lv)) out[it.slot] = id; }
  return out;
}
