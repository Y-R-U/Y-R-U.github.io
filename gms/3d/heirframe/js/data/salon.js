// S9 venues (docs/SANDBOX.md §7): Lacquer frame salon (Brightline) and the Nexus Frames showroom + parts bazaar (Aurum).
// Cosmetics are flat prices (not level-scaled): a small early sink. Rentals can't be customised (HireFrame owns them).
export const SALON_OPEN = 10 * 60, SALON_CLOSE = 22 * 60;
export const SHOWROOM_OPEN = 8 * 60, SHOWROOM_CLOSE = 20 * 60;
export const salonOpenAt = (min) => min >= SALON_OPEN && min < SALON_CLOSE;
export const showroomOpenAt = (min) => min >= SHOWROOM_OPEN && min < SHOWROOM_CLOSE;
export const VENUES = {
  salon: { id: 'salon', name: 'Lacquer · frame salon', street: 'brightline', open: SALON_OPEN, close: SALON_CLOSE, openAt: salonOpenAt },
  showroom: { id: 'showroom', name: 'Nexus Frames showroom', street: 'aurum_plaza', open: SHOWROOM_OPEN, close: SHOWROOM_CLOSE, openAt: showroomOpenAt },
};

export const COLOURS = [
  { id: 'graphite', name: 'Graphite', hex: 0x2b2f36 }, { id: 'black', name: 'Jet', hex: 0x0c0d10 },
  { id: 'white', name: 'Porcelain', hex: 0xeef1f4 }, { id: 'bone', name: 'Bone', hex: 0xd9d0bc },
  { id: 'crimson', name: 'Crimson', hex: 0xb8222b }, { id: 'tangerine', name: 'Tangerine', hex: 0xff7a1a },
  { id: 'sunflower', name: 'Sunflower', hex: 0xffc531 }, { id: 'lime', name: 'Lime', hex: 0x86c943 },
  { id: 'jade', name: 'Jade', hex: 0x169a72 }, { id: 'teal', name: 'Teal', hex: 0x1f8f9a },
  { id: 'sky', name: 'Sky', hex: 0x52b4f5 }, { id: 'cobalt', name: 'Cobalt', hex: 0x2647c9 },
  { id: 'violet', name: 'Violet', hex: 0x6f45cf }, { id: 'magenta', name: 'Magenta', hex: 0xd83a92 },
  { id: 'rose', name: 'Rose gold', hex: 0xe2a08c }, { id: 'olive', name: 'Olive', hex: 0x5d6236 },
];
export const ACCENTS = [
  { id: 'cyan', name: 'Cyan', hex: 0x5fe8ff }, { id: 'amber', name: 'Amber', hex: 0xffa830 },
  { id: 'lime', name: 'Acid', hex: 0x9dff4a }, { id: 'pink', name: 'Hot pink', hex: 0xff4fb4 },
  { id: 'violet', name: 'Ultraviolet', hex: 0xa070ff }, { id: 'red', name: 'Signal red', hex: 0xff3030 },
  { id: 'white', name: 'Cold white', hex: 0xe8f4ff }, { id: 'gold', name: 'Gold', hex: 0xffd06a },
];
export const FINISHES = [
  { id: 'matte', name: 'Matte', price: 40, metal: 0.12, rough: 0.78 },
  { id: 'gloss', name: 'Gloss', price: 90, metal: 0.3, rough: 0.2, coat: 1 },
  { id: 'chrome', name: 'Chrome', price: 350, metal: 1, rough: 0.07 },
  { id: 'pearl', name: 'Pearl', price: 600, metal: 0.25, rough: 0.28, coat: 1, iri: 1 },
];
export const DECALS = [
  { id: 'stripes', name: 'Twin stripes', price: 60 }, { id: 'num07', name: 'Race number 07', price: 80 },
  { id: 'num88', name: 'Race number 88', price: 80 }, { id: 'bolt', name: 'Bolt', price: 90 },
  { id: 'wings', name: 'Wings', price: 120 }, { id: 'comet', name: 'Comet', price: 120 },
  { id: 'paw', name: 'Paw print', price: 70 }, { id: 'checker', name: 'Checker', price: 90 },
  { id: 'ld_teal', name: 'LINKDAY plate · teal', price: 50 }, { id: 'ld_sunset', name: 'LINKDAY plate · sunset', price: 50 },
  { id: 'ld_mono', name: 'LINKDAY plate · mono', price: 50 },
];
export const FACES = [
  { id: 'visor', name: 'Wrap visor', price: 220 }, { id: 'slit', name: 'Slit mask', price: 260 },
  { id: 'twin', name: 'Twin lenses', price: 240 }, { id: 'grille', name: 'Grille jaw', price: 300 },
  { id: 'halo', name: 'Halo ring', price: 420 },
];
export const COLOUR_PRICE = { pri: 60, sec: 45, acc: 35 };
export const LOOK_KEYS = ['pri', 'sec', 'acc', 'finish', 'decal', 'face'];
const LISTS = { pri: COLOURS, sec: COLOURS, acc: ACCENTS, finish: FINISHES, decal: DECALS, face: FACES };
export const lookOption = (key, id) => (id == null ? null : LISTS[key]?.find((o) => o.id === id) || null);
export const partPrice = (key, id) => (id == null ? 0 : COLOUR_PRICE[key] ?? lookOption(key, id)?.price ?? 0);

// price of going from look a to look b: each changed part costs its new option (going back to stock is free)
export function lookCost(a, b) {
  let n = 0;
  for (const k of LOOK_KEYS) if ((a?.[k] ?? null) !== (b?.[k] ?? null)) n += partPrice(k, b?.[k] ?? null);
  return n;
}
export function cleanLook(look) {
  const out = {};
  for (const k of LOOK_KEYS) { const v = look?.[k]; if (v != null && lookOption(k, v)) out[k] = v; }
  return Object.keys(out).length ? out : null;
}
