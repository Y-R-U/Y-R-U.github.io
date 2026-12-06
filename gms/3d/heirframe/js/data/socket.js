import { L } from './balance.js';

// The Socket (docs/SANDBOX.md §7): charging lounge in Aurum Plaza. Taste-feeds are sent down the Link to your body.
// One feed at a time: buying another replaces it, buying the same one tops it back up to full.
// Prices scale like contract pay (×1.09 a level), so a feed is worth about the same at every level.
export const SOCKET_OPEN = 16 * 60, SOCKET_CLOSE = 4 * 60;
// a booth charge is a full repair, so it is priced like 1.25 repair kits (same L curve) and limited per game day
export const SOCKET_CHARGE = { base: 25, minutes: 20, perDay: 3 };
export const FEEDS = [
  { id: 'citrus', name: 'Citrus Spark', base: 20, hours: 8, effect: 'xp', pct: 0.1, color: '#ffd23f',
    desc: 'Sharp and sweet, fizzing on a tongue you left at home.', tag: '+10% XP' },
  { id: 'stew', name: 'Grandma\'s Stew', base: 30, hours: 10, effect: 'pay', pct: 0.1, color: '#e0894a',
    desc: 'Slow-cooked, peppery, a kitchen you half remember.', tag: '+10% contract pay' },
  { id: 'rain', name: 'Rain on Tin', base: 18, hours: 8, effect: 'regen', pct: 0.4, color: '#7fc8ff',
    desc: 'Not a flavour, exactly. Cool air, a tin roof, nowhere to be.', tag: '+40% energy and shield regen' },
  { id: 'salt', name: 'Salt & Vinegar', base: 15, hours: 6, effect: 'loot', pct: 0.2, color: '#c9e86a',
    desc: 'A paper cone of chips by a harbour you never saw.', tag: '+20% credits from kills' },
  { id: 'pepper', name: 'Ghost Pepper', base: 22, hours: 6, effect: 'calm', pct: 0.5, color: '#ff5a4f',
    desc: 'Your body sweats, your frame keeps its cool.', tag: 'Heat cools 50% faster' },
  { id: 'cocoa', name: 'Midnight Cocoa', base: 25, hours: 12, effect: 'luck', pct: 0.5, color: '#b07ad8',
    desc: 'Thick and dark, with a skin on top. Everything feels lucky.', tag: 'Bots break down half as often' },
];
export const FEED = Object.fromEntries(FEEDS.map((f) => [f.id, f]));
export const feedPrice = (f, level) => Math.round(f.base * Math.pow(1.09, Math.max(0, level - 1)));
export const chargePrice = (level) => Math.round(SOCKET_CHARGE.base * L(level));
export const socketOpenAt = (min) => min >= SOCKET_OPEN || min < SOCKET_CLOSE;
