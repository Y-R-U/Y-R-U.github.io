// Merv's crate over there, with prices on it. Other finds every twenty minutes of play, always some the hero has not got; the rest is always in it. No page, no three.js: Node can test it.
//   D.shop: { until: hour of the game's clock, list: [ids], sold: [ids], n: how many times it was filled, bought: how many things in all }
import { ITEMS, VALUES } from './bag.js';
import { TUNE } from './tuning.js';
const T = TUNE.shop;
// use: what the button in the book says; none: it is not for using there, or it works by itself
export const GOODS = {
  cordial: { name: "Merv's Cordial", art: 'cordial', hue: '#ff9a6a', use: 'Drink it', what: `Gives back ${Math.round(T.goods.cordial.heal * 100)} % of your health at once`, more: 'Drink it from the book, also in the middle of a fight. Time waits while you swallow.', note: "Elderflower, mostly. It's the mostly that does it." },
  dock: { name: 'Dock Leaves', art: 'dock', hue: '#7fe08a', use: 'Rub it on', what: `Takes the venom out, and keeps it out for ${T.goods.dock.time / 60} minutes`, more: 'Rub it on from the book, before the rats or after them.', note: 'They grow next to the nettles. Everything else in here should be that organised.' },
  posy: { name: 'A Bunch of Roses', art: 'posy', hue: '#ff8fb4', what: 'For somebody at home who has had a long week', more: "Go home and give it to your mum or your dad. It doesn't fix anything. It helps.", note: "Cut them myself. The hedge knows. We've talked." },
  flask: { name: 'The Flask', art: 'flask', hue: '#8fc7ff', last: true, use: 'Drink it', what: 'One free cordial on every visit over here', more: 'It fills itself, once each time you come over. Nobody asks how. Yours for good.', note: "It was full when it was handed in. It's always full. I've stopped looking." },
  hook: { name: 'The Spare Hook', art: 'hook', hue: '#ffd36a', last: true, what: 'One more active slot, for good', more: 'You can wear one more find at the same time, on top of what Gathering, Shaping and Warding open.', note: "I don't know what hung on it. It's been very patient." },
};
export const cost = id => GOODS[id] ? T.goods[id].price : VALUES[ITEMS[id].tier] * T.times;
export const tierFor = hero => T.tiers.reduce((a, [l, t]) => hero >= l ? t : a, 0);
// what the crate holds next. has: ids the hero carries or has lying about; was: what was in it before. No find that belongs to somebody
export function fill({ hero, has = new Set(), was = [], random = Math.random }) {
  const top = tierFor(hero), all = Object.keys(ITEMS).filter(id => !ITEMS[id].from && ITEMS[id].tier <= top && ITEMS[id].tier >= top - 2), out = [], pick = l => { const q = l.filter(id => !out.includes(id)); if (!q.length) return false; out.push(q[random() * q.length | 0]); return true; };
  // the best he may have, one of the next best, and the rest from anywhere; first what he lacks and has not just seen
  for (const l of [all.filter(id => !has.has(id) && !was.includes(id)), all.filter(id => !has.has(id)), all]) { if (!out.length) pick(l.filter(id => ITEMS[id].tier === top)); if (out.length === 1) pick(l.filter(id => ITEMS[id].tier === Math.max(0, top - 1))); while (out.length < T.finds && pick(l)); }
  return out.sort((a, b) => ITEMS[a].tier - ITEMS[b].tier);
}
// on the card at the front, another one with every filling
export const CARDS = ["Lost property. You're paying for the minding, not the thing. Merv", "Gone for my tea. Put the money in the lid. I know how many there are. Merv", "No refunds. No returns. That's how it all got in here. Merv", "If it's yours, it's free. You'd have to prove it. Nobody ever has. Merv"];
export const NO = { poor: n => `You're ${n} short. I'd let you have it, but then I'd have to let the ducks. Merv`, room: () => 'Your backpack is full. Sell or drop something first', have: id => GOODS[id].last ? 'Yours already' : `${T.goods[id].most > 1 ? `You carry ${T.goods[id].most}. That's` : "You've got one. That's"} plenty`, sold: () => 'Gone. You were quick' };
// using what was bought, from the book. '' it can be used now, else what to say instead
export function blocked(id, { bag, fight }) {
  if (id === 'flask' ? !bag.full : !bag.goods[id]) return id === 'flask' ? 'Empty until next time' : 'None left'; if (!fight.active || fight.down) return 'Not now';
  return id === 'dock' ? fight.clear > 0 ? `Works for ${Math.ceil(fight.clear / 60)} min` : '' : fight.health >= fight.most ? 'You are quite well' : '';
}
export function use(id, { bag, fight }) {
  if (!GOODS[id]?.use || blocked(id, { bag, fight })) return false; if (id === 'dock') fight.salve(T.goods.dock.time); else fight.heal(fight.most * T.goods.cordial.heal); if (id === 'flask') bag.full = false; else if (!--bag.goods[id]) delete bag.goods[id]; return true;
}
export function createShop({ data, bag, hero, random = Math.random }) {
  const S = data.shop ||= {}; if (!Array.isArray(S.list)) Object.assign(S, { until: -1, list: [], sold: [], n: 0, bought: 0 }); S.list = S.list.filter(id => Object.hasOwn(ITEMS, id) && !ITEMS[id].from);
  const has = () => new Set([...Object.values(bag.slots), ...bag.floor].map(s => s.id));
  const api = {
    state: S, cost,
    // looked into: other finds, if it is time for them
    open() { if (!S.list.length || data.clock >= S.until || S.until > data.clock + T.every) { S.list = fill({ hero: hero(), has: has(), was: S.list, random }); S.sold = []; S.until = data.clock + T.every; S.n++; } return api.finds; },
    get finds() { return S.list.map(id => ({ id, sold: S.sold.includes(id) })); }, get left() { return Math.max(0, S.until - data.clock); },
    // why it cannot be bought: '' it can, 'sold', 'have' as many as one can have, 'room' none in the pack, 'poor'
    no(id) { if (GOODS[id]) { if ((bag.goods[id] || 0) >= T.goods[id].most) return 'have'; } else if (!S.list.includes(id) || S.sold.includes(id)) return 'sold'; else if (!bag.room(id)) return 'room'; return bag.coins < cost(id) ? 'poor' : ''; },
    buy(id) { if (!GOODS[id] && !Object.hasOwn(ITEMS, id) || api.no(id)) return false; if (!bag.spend(cost(id))) return false; if (GOODS[id]) { bag.goods[id] = (bag.goods[id] || 0) + 1; if (id === 'flask') bag.full = true; bag.refresh(); } else { bag.add(id); S.sold.push(id); } S.bought++; if (id === 'posy') S.posies = (S.posies || 0) + 1; return true; },
  };
  return api;
}
