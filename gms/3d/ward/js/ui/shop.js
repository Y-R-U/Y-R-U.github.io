// The page of Merv's crate in the book: what it holds, what it costs, and a sheet with price and balance before anything is paid. Opened from the crate (js/game/happenings/crate.js), never by itself.
import { ITEMS, RARITY, EFFECT, effects, SELL_LEVEL } from '../game/bag.js';
import { GOODS, CARDS, NO, cost } from '../game/shop.js';
import { TUNE } from '../game/tuning.js';
import { whole } from './icons.js';
import { relic, thumbnail } from './relics.js';
const pct = n => '+' + +(100 * n).toFixed(1) + '%', coin = '<i class="goldPiece" aria-hidden="true">✦</i>', money = n => `${coin} ${whole(n)}`;
const image = id => `<img alt="" draggable="false" src="${relic(id)}">`, hue = id => GOODS[id]?.hue || RARITY[ITEMS[id].tier][1], name = id => (GOODS[id] || ITEMS[id]).name;
export function shopPage(root, game, redraw, sound, dismiss) {
  const { bag, shop } = game, powers = id => Object.entries(effects({ id, n: 1 }, bag.good)), what = id => GOODS[id]?.what || powers(id).map(([k, v]) => `${pct(v)} ${EFFECT[k][0].toLowerCase()}`).join(' · '), held = id => bag.goods[id] || 0;
  const why = id => { const n = shop.no(id); return n && NO[n](n === 'poor' ? cost(id) - bag.coins : id); };
  const row = id => { const n = shop.no(id), done = n === 'sold' || n === 'have' && GOODS[id]?.last; return `<button type="button" class="ware${done ? ' gone' : ''}${n === 'poor' ? ' dear' : ''}" data-ware="${id}" style="--hue:${hue(id)}" aria-label="${name(id)}, ${done ? 'not for sale' : cost(id) + ' coins'}">${thumbnail(id)}<span><b>${name(id)}${held(id) > 1 ? ` ×${held(id)}` : ''}</b><small>${what(id)}</small></span><em>${done ? n === 'sold' ? 'Sold' : 'Yours' : money(cost(id))}</em></button>`; };
  const part = (title, ids, more = '') => `<section><h3>${title}${more && `<small>${more}</small>`}</h3><div class="wares">${ids.map(row).join('')}</div></section>`;
  function render() {
    const l = shop.open(), min = Math.max(1, Math.ceil(shop.left / 60)), ids = Object.keys(GOODS);
    return `<header class="prices"><p>“${CARDS[(shop.state.n - 1) % CARDS.length].replace(/ Merv$/, '”</p><b>Merv</b>')}<strong class="wallet" aria-label="${bag.coins} coins">${money(bag.coins)}</strong></header>
      ${part('Finds', l.map(q => q.id), `Others in ${min} min`)}${part('To use up', ids.filter(id => !GOODS[id].last))}${part('To save up for', ids.filter(id => GOODS[id].last), 'Yours for good')}
      <footer>${game.skills.level('gathering') < SELL_LEVEL ? `Finds can be sold from Gathering ${SELL_LEVEL} on.` : 'Coins come from finds: open one in Inventory and sell it.'}</footer>`;
  }
  function inspect(id) {
    if (!Object.hasOwn(GOODS, id) && !Object.hasOwn(ITEMS, id)) return; const g = GOODS[id], no = shop.no(id), gone = no === 'sold' || no === 'have', p = cost(id), modal = document.createElement('div'), n = g ? held(id) : Object.values(bag.slots).filter(s => s.id === id).reduce((a, s) => a + s.n, 0);
    modal.className = 'inspect'; modal.dataset.ware = id; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', name(id)); modal.style.setProperty('--hue', hue(id));
    modal.innerHTML = `<article class="offer"><button class="dismiss" aria-label="Close details" data-cancel>×</button>
      <header>${image(id)}<div><div class="grade">${g ? g.last ? 'Yours for good' : `Up to ${TUNE.shop.goods[id].most}` : RARITY[ITEMS[id].tier][0]}</div><h2>${name(id)}</h2><div class="quantity">${n ? `You have ${n}` : 'You have none'}</div></div></header>
      <div class="powers">${g ? `<section><strong>${g.what}</strong><p>${g.more}</p></section><section><p class="note">“${g.note}”</p></section>` : powers(id).map(([k, v]) => `<section><strong>${pct(v)} <span>${EFFECT[k][0]}</span></strong><p>${EFFECT[k][1]}</p></section>`).join('')}</div>
      <div class="ledger"><p>Price <b>${money(p)}</b></p><p>You have <b>${money(bag.coins)}</b></p>${no ? '' : `<p>Left afterwards <b>${money(bag.coins - p)}</b></p>`}</div>
      <p class="${no ? "loss" : "equipInfo"}">${no ? why(id) : g ? "" : "It goes into your backpack. Activate it there to use it."}</p>
      <div class="lootActions"><button type="button" data-cancel>${no ? 'Back' : 'Not now'}</button>${no ? '' : `<button type="button" data-apply>Buy · ${money(p)}</button>`}</div></article>`;
    if (gone) modal.querySelector('.ledger').remove();
    for (const el of root.children) el.inert = true; root.append(modal); modal.querySelector('.dismiss').focus({ preventScroll: true });
    modal.onclick = e => {
      e.stopPropagation(); const b = e.target.closest('button'); if (e.target === modal || b?.hasAttribute('data-cancel')) { dismiss(); return; } if (!b?.hasAttribute('data-apply')) return;
      if (!shop.buy(id)) { dismiss(); redraw(true); return; } game.save.write(); game.tell('shop', { what: 'bought', id }); dismiss(); sound('find'); redraw(true);
    };
  }
  // in the inventory: what was bought and has not been used up
  const kept = () => { const l = Object.keys(GOODS).filter(held); return l.length ? `<section class="kept"><h3>From the crate</h3><div class="wares">${l.map(id => { const g = GOODS[id], no = g.use && game.whyNot(id); return `<div class="ware" style="--hue:${g.hue}">${thumbnail(id)}<span><b>${g.name}${held(id) > 1 ? ` ×${held(id)}` : ''}</b><small>${id === 'posy' ? 'Take it home' : id === 'hook' ? 'One more active slot' : g.what}</small></span>${g.use ? `<button type="button" data-use="${id}"${no ? ' disabled' : ''}>${no || g.use}</button>` : ''}</div>`; }).join('')}</div></section>` : ''; };
  return { render, inspect, kept };
}
