import { ITEMS, RARITY, EFFECT, effects, SELL_LEVEL } from '../game/bag.js';
import { whole } from './icons.js';
import { relic, thumbnail } from './relics.js';

const pct = n => '+' + +(100*n).toFixed(2) + '%';
const coin = '<i class="goldPiece" aria-hidden="true">✦</i>';
const money = n => coin + ' ' + whole(n);
const cap = text => text[0].toUpperCase() + text.slice(1);
const image = id => `<img alt="" draggable="false" src="${relic(id)}">`;
const colour = id => RARITY[ITEMS[id].tier][1];
const cell = (key, s, active=false) => {
  if (!s) return `<div class="relic empty" data-cell="${key}" aria-label="Empty space"></div>`;
  const item = ITEMS[s.id];
  return `<button class="relic${active?' lit':''}" data-cell="${key}" style="--hue:${colour(s.id)}"
    aria-label="${item.name}, ${RARITY[item.tier][0]}, ×${s.n}${active?', active':''}" title="${item.name}">
    ${thumbnail(s.id)}${active?'<i>✓</i>':''}${s.n>1?`<b>×${s.n}</b>`:''}</button>`;
};

export function inventory(root, game, redraw, sound, kept = () => '') {
  const {bag} = game, get = k => k.startsWith('@') ? bag.floor[+k.slice(1)] : bag.slots[k];
  const buffs = s => Object.entries(effects(s,bag.good));
  const summary = s => buffs(s).map(([id,v])=>pct(v)+' '+EFFECT[id][0].toLowerCase()).join(' · ');
  let drag, suppress = false;
  const save = () => {
    if (game.fight.health>game.fight.most) game.fight.health=game.fight.most;
    game.save.write(); sound('ui:set'); redraw(true);
  };
  const render = () => {
    bag.refresh();
    const {active,slots,capacity,floor,places} = bag;
    const next = bag.locks.sort(([a,l],[b,m])=>l-game.skills.level(a)-(m-game.skills.level(b)))[0];
    const single = active.length===1 && capacity===1 ? slots[active[0]] : null;
    const zone = game.stage.place.id;
    return `<section class="loadout">
      <h3>Active <span>${active.length} / ${capacity}</span>
        ${next?`<small>Next slot · ${cap(next[0])} ${next[1]}</small>`:''}</h3>
      <div class="socketRow" data-sockets>
        ${active.map(k=>cell(k,slots[k],true)).join('')}
        ${Array.from({length:capacity-active.length},()=>'<div class="relic empty socket" data-empty>+</div>').join('')}
        ${single?`<div class="feature"><strong>${ITEMS[single.id].name}</strong><div>${summary(single)}</div></div>`:
          !active.length?'<div class="feature">Drag an item here to activate it</div>':''}
      </div>
      ${active.length>1?`<div class="totalBuffs">${Object.entries(bag.stats).filter(([,n])=>n).map(([id,n])=>`<span><b>${pct(n)}</b> ${EFFECT[id][0]}</span>`).join('')}</div>`:''}
    </section>
    ${kept()}
    <section class="satchel">
      <h3>Backpack <span>${Object.keys(slots).length} / ${places.length}</span><strong class="wallet" aria-label="${bag.coins} coins">${money(bag.coins)}</strong></h3>
      <div class="relicGrid">${places.map(k=>cell(k,slots[k],active.includes(k))).join('')}</div>
    </section>
    <section class="floorLoot" data-ground>
      <h3>On the ground <span>${floor.length}</span><small>${cap(zone)}</small></h3>
      ${floor.length?`<div class="relicGrid">${floor.map((s,i)=>cell('@'+i,s)).join('')}</div>`:'<p>Extra items stay here until you collect them.</p>'}
    </section>
    <footer>Stack limit ${bag.stack} · Drag to move or equip
      <details><summary>Backpack upgrades</summary>
        <p>${bag.nextPack?`Shaping ${bag.nextPack[0]} expands your pack to ${bag.nextPack[1]} spaces.`:'Backpack fully expanded.'}
        Gathering, Shaping and Warding raise the stack limit together, up to 999 at 200 combined levels.</p>
        <p>${bag.locks.length?'Active slots unlock at '+bag.locks.map(([key,n])=>cap(key)+' '+n).join(', ')+'.':'All active slots unlocked.'}</p>
      </details></footer>`;
  };
  function dismiss() {
    if (drag) finish({pointerId:drag.id,type:'pointercancel'});
    const modal = root.querySelector('.inspect');
    if (!modal) return false;
    modal.remove();
    for (const el of root.children) el.inert=false;
    root.querySelector('[data-cell="'+modal.dataset.origin+'"]')?.focus({preventScroll:true});
    return true;
  }
  function inspect(k) {
    const s=get(k); if (!s) return;
    const it=ITEMS[s.id], active=bag.active.includes(k), ground=k.startsWith('@');
    const replace=!active && !ground && bag.active.length>=bag.capacity;
    const room=ground ? bag.room(s.id) : 0, full=ground && !room;
    const choices=replace?bag.active:full?bag.places.filter(p=>!ITEMS[bag.slots[p].id].keep && bag.slots[p].id!==s.id):[];
    if (full) choices.sort((a,b)=>Number(bag.active.includes(a))-Number(bag.active.includes(b)));
    const modal=document.createElement('div');
    modal.className='inspect'; modal.dataset.origin=k;
    modal.setAttribute('role','dialog'); modal.setAttribute('aria-modal','true'); modal.setAttribute('aria-label',it.name);
    modal.style.setProperty('--hue',colour(s.id));
    const n=Math.min(s.n,bag.stack), stack={id:s.id,n};
    const stronger=n<bag.stack?effects({id:s.id,n:n+1},bag.good):null;
    modal.innerHTML=`<article>
      <button class="dismiss" aria-label="Close details" data-cancel>×</button>
      <header>${image(s.id)}
        <div><div class="grade">${RARITY[it.tier][0]} · ${ground?'Ground':active?'Active':'Backpack'}</div>
        <h2>${it.name}</h2><div class="quantity">${s.n} ${ground?"here":"held"} · ${bag.stack} per stack</div></div>
      </header>
      <div class="powers">${buffs(stack).map(([id,v])=>`<section><strong>${pct(v)} <span>${EFFECT[id][0]}</span></strong>
        <p>${EFFECT[id][1]}</p>${stronger?`<small>At ×${n+1} &nbsp; ${pct(stronger[id])}</small>`:''}</section>`).join('')}</div>
      <p class="equipInfo">${ground?'Pick up to store. Activate a stack to use its powers.':active?'Working automatically while active.':'Activate for a continuous bonus.'} ${!stronger?'Stack at capacity.':''}</p>
      ${choices.length?`<label>${full?'Leave on the ground':'Replace active item'}<select>${choices.map(key=>`<option value="${key}">${ITEMS[bag.slots[key].id].name} ×${bag.slots[key].n}</option>`).join('')}</select></label><p class="loss"></p>`:''}
      <div class="offerBar">${bag.price(s.id)?`<button data-sell>Sell${s.n>1?' stack':''} · ${money(bag.price(s.id,s.n))}</button><span>Wallet ${money(bag.coins)}</span>`:`<span>Sell for coins at Gathering ${SELL_LEVEL}</span>`}</div>
      <div class="lootActions">${!ground&&!it.keep?'<button data-leave>Drop stack</button>':''}
        <button data-apply ${full&&!choices.length?'disabled':''}>${full&&!choices.length?'Pack full':full?'Exchange stacks':ground?(room<s.n?'Pick up ×'+room:'Pick up'):active?'Deactivate':replace?'Swap active item':'Activate'}</button></div>
    </article>`;
    const select=modal.querySelector('select');
    if (select) {
      const preview=()=>{
        const current = bag.slots[select.value];
        modal.querySelector('.loss').textContent = bag.active.includes(select.value)
          ? 'Removes ' + summary(current)
          : 'Leaves ' + summary(current) + ' in this zone.';
      };
      select.onchange=preview; preview();
    }
    for (const el of root.children) el.inert=true;
    root.append(modal);
    modal.querySelector('[data-cancel]').focus({preventScroll:true});
    modal.onclick=e=>{
      e.stopPropagation();
      const btn=e.target.closest('button');
      if (e.target===modal || btn?.hasAttribute('data-cancel')) {dismiss();return;}
      if (!btn) return;
      if (btn.hasAttribute('data-sell')) {
        const trade = document.createElement('section');
        trade.className='tradeSheet';
        trade.innerHTML=`<header>${image(s.id)}<div><div class="grade">Gathering · +${bag.tradeBonus}% value</div><h2>Sell ${it.name}</h2><p>${s.n} available</p></div></header>
        ${s.n>1?`<label>Quantity <output></output><input type="range" min="1" max="${s.n}" value="${s.n}"></label><div class="qtyKeys"><button data-n="-1">−</button><button data-n="1">+</button><button data-n="${s.n}">All</button></div>`:''}
        <div class="ledger"></div><p class="loss"></p>
        <div class="lootActions"><button data-return>Back</button><button data-apply>Confirm sale</button></div>`;
        const slider=trade.querySelector('input'), count=()=>slider?+slider.value:1;
        const update=()=>{
          const n=count(), pay=bag.price(s.id,n);
          if (slider) trade.querySelector('output').textContent=n;
          trade.querySelector('.ledger').innerHTML=`<p>Receive <b>${money(pay)}</b></p><p>New balance <b>${money(bag.coins+pay)}</b></p>`;
          trade.querySelector('.loss').textContent = it.keep?'Unique gift. Selling it is permanent.':active?(s.n===n?'This will remove its active bonus.':'This will reduce its active bonus.'):'Sold items cannot be recovered.';
        };
        trade.oninput=update;
        trade.onclick=ev=>{
          ev.stopPropagation();
          const button=ev.target.closest('button'); if(!button)return;
          if (button.hasAttribute('data-return')) {dismiss();inspect(k);return;}
          if (button.dataset.n) {slider.value=count()+Number(button.dataset.n);update();return;}
          if (get(k)===s && bag.sell(k,count())) { dismiss(); save(); }
        };
        modal.querySelector('article').replaceChildren(trade);
        modal.scrollTop=0; update(); trade.querySelector('[data-return]').focus({preventScroll:true});
        return;
      }
      if (btn.hasAttribute('data-leave')) bag.drop(k);
      else if (ground) bag.pickup(+k.slice(1),select?.value);
      else if (active) bag.off(k);
      else bag.activate(k,select?.value);
      dismiss(); save();
    };
  }
  function move(e) {
    if (!drag || drag.id!==e.pointerId) return;
    const d=drag, dx=e.clientX-d.x, dy=e.clientY-d.y;
    if (!d.ghost && !d.scroll && Math.hypot(dx,dy)<7) return;
    if (!d.ghost && d.touch && d.body.scrollHeight>d.body.clientHeight && (d.scroll || performance.now()-d.time<190 && Math.abs(dy)>Math.abs(dx))) {
      d.scroll=true; d.body.scrollTop=d.top-dy; return;
    }
    if (!d.ghost) {
      const ghost=d.ghost=document.createElement('img');
      ghost.src=relic(get(d.key).id); ghost.className='lootGhost'; document.body.append(ghost);
      d.el.classList.add('lift');
      const scroll=()=>{
        if (d!==drag) return;
        const bounds=d.body.getBoundingClientRect();
        if (d.cy<bounds.top+28) d.body.scrollTop-=7;
        if (d.cy>bounds.bottom-28) d.body.scrollTop+=7;
        requestAnimationFrame(scroll);
      };
      requestAnimationFrame(scroll);
    }
    d.cy=e.clientY;
    d.ghost.style.transform='translate('+(e.clientX-34)+'px,'+(e.clientY-42)+'px)';
    d.over?.classList.remove('over');
    d.over=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell],[data-empty],[data-ground],[data-sockets]');
    d.over?.classList.add('over');
  }
  function finish(e) {
    if (!drag || e.pointerId!==drag.id) return;
    const d=drag; drag=null;
    d.ghost?.remove(); d.el.classList.remove('lift'); d.over?.classList.remove('over');
    suppress=!!(d.ghost || d.scroll);
    if (!d.ghost || !d.over || e.type!=='pointerup') return;
    const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell],[data-empty],[data-ground],[data-sockets]');
    if (!el || !root.contains(el)) return;
    const dest=el.dataset.cell, k=d.key;
    if (k.startsWith('@')) {
      if (dest && !dest.startsWith('@') && !bag.slots[dest]) bag.pickup(+k.slice(1),dest);
      else if (dest && !dest.startsWith('@')) {
        inspect(k);
        const select=root.querySelector('.inspect select');
        if (select && Array.from(select.options).some(o=>o.value===dest)) { select.value=dest; select.onchange(); }
        return;
      }
    } else if (el.closest('[data-ground]')) bag.drop(k);
    else if (el.closest('[data-sockets]')) {
      if (!bag.activate(k,dest) && !bag.active.includes(k)) { inspect(k); return; }
    }
    else if (dest) bag.move(k,dest);
    save();
  }
  root.addEventListener('pointerdown',e=>{
    if (drag) return;
    suppress=false;
    const el=e.target.closest('button[data-cell]');
    if (!el || e.button!==0) return;
    const body=root.querySelector('.body');
    drag={el,key:el.dataset.cell,id:e.pointerId,x:e.clientX,y:e.clientY,body,top:body.scrollTop,touch:e.pointerType==='touch',time:performance.now()};
    el.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove',move);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) root.addEventListener(type,finish);
  root.addEventListener('click',e=>{
    if (suppress && e.detail) {e.stopImmediatePropagation();suppress=false;}
  },true);
  return {render,inspect,dismiss};
}
