import { Surface } from '../render/px.js';
import { icon, iconURL } from './pix.js';
import { SKILLS } from '../data/skills.js';
import { zoneData } from '../data/zones.js';
import { BOONS, FAMILIES, TIER_COLOR } from '../data/boons.js';
import { itemIcon } from './itemart.js';
import { itemName, itemColor, rarityName } from '../meta/items.js';

// The in-play HUD. One set of buttons serves both worlds: on desktop they sit in the dock and show keys, on touch CSS
// fans them around the thumb (css/ui.css). The spirit orb IS the expand button.
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const OBJ = { orb: 'Fill the orb', full: 'The orb is full. Expand', mini: 'Evict the Bailiff', wave: 'Hold your ground', call: 'Something is knocking at the Anchor', boss: 'Serve notice on the Landlord', won: 'The street is yours', dead: '' };

export function createHud({ root, input, getSim, project, onPause, onHelp, onGear, onSkip }) {
  const el = h(`<div id="hud">
    <div class="vig low"></div><div class="vig dreadv"></div>
    <div class="tl"><div class="lv"><b>1</b></div><div class="bars"><div class="bar hp"><i class="lag"></i><i class="v"></i><i class="sh"></i><span></span></div><div class="bar xp"><i class="v"></i></div><div class="bar dread"><i class="v"></i><em>DREAD</em></div></div><div class="coins">${icon('coin', 'ffcf50', 1)}<b>0</b></div><div class="hb"></div></div>
    <div class="tc"><div class="obj"><span></span><div class="pips"></div></div><div class="bossbar"><div class="nm"></div><div class="bb"><i class="lag"></i><i class="v"></i><s></s><s></s><s></s></div></div></div>
    <div class="toast"></div>
    <div class="cut"><div class="b1"></div><div class="b2"></div><div class="sub"><em></em><span></span></div><button class="skip" aria-label="Skip">Skip &#9656;&#9656;</button></div>
    <div class="plate"><div class="b1"></div><div class="b2"></div><div class="txt"><div class="n"></div><div class="t"></div><div class="l"></div></div></div>
    <div class="finger">${icon('arrowR', 'ff5a6c', 2)}</div>
    <div class="dock">
      <button id="sk1" class="slot" aria-label="Skill 1"><u></u><i class="cd"></i><kbd>Q</kbd></button>
      <button id="sk2" class="slot" aria-label="Skill 2"><u></u><i class="cd"></i><kbd>R</kbd></button>
      <button id="orb" aria-label="Expand the domain"><canvas width="46" height="46"></canvas><em>EXPAND</em><kbd>E</kbd></button>
      <button id="dsh" class="slot" aria-label="Dash"><u style="background-image:url(${iconURL('dash', '9ce8ff')})"></u><i class="cd"></i><kbd>Shift</kbd></button>
      <button id="atk" aria-label="Attack"><u style="background-image:url(${iconURL('sword', 'fff0d0')})"></u></button>
    </div>
    <div class="lootq"></div><div class="tags"></div>
    <div class="corner"><button id="bag" aria-label="Gear">${icon('cube', 'f4e6c4', 1.3)}</button><button id="help" aria-label="Help">?</button><button id="pause" aria-label="Pause"><b></b><b></b></button></div>
  </div>`);
  root.appendChild(el);
  const $ = (s) => el.querySelector(s), q = { lv: $('.lv b'), hp: $('.hp .v'), lag: $('.hp .lag'), sh: $('.hp .sh'), hpt: $('.hp span'), xp: $('.xp .v'), dread: $('.dread'), dv: $('.dread .v'), coin: $('.coins b'), obj: $('.obj span'), pips: $('.pips'), boss: $('.bossbar'), bn: $('.bossbar .nm'), bv: $('.bossbar .v'), bl: $('.bossbar .lag'), ticks: el.querySelectorAll('.bossbar s'), toast: $('.toast'), plate: $('.plate'), pn: $('.plate .n'), pt: $('.plate .t'), pl: $('.plate .l'), finger: $('.finger'), orb: $('#orb'), low: $('.low'), dreadv: $('.dreadv'), boons: $(".hb"), sk: [$('#sk1'), $('#sk2')], dash: $('#dsh') };
  const last = {}, set = (k, v, fn) => { if (last[k] !== v) { last[k] = v; fn(v); } };
  const bind = (b, k) => b.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') input.touchMode(); e.preventDefault(); e.stopPropagation(); input.press(k); b.classList.add('dn'); setTimeout(() => b.classList.remove('dn'), 110); });
  bind(q.sk[0], 'skill1'); bind(q.sk[1], 'skill2'); bind(q.orb, 'expand'); bind(q.dash, 'dash');
  const atk = $('#atk'); atk.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') input.touchMode(); e.preventDefault(); e.stopPropagation(); input.hold(true); atk.classList.add('dn'); try { atk.setPointerCapture(e.pointerId); } catch { /* synthetic */ } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) atk.addEventListener(t, () => { input.hold(false); atk.classList.remove('dn'); });
  $('.cut .skip').addEventListener('click', () => onSkip?.()); $('#pause').addEventListener('click', onPause); $('#bag').addEventListener('click', () => onGear?.()); $('#help').addEventListener('click', onHelp);

  // ---- orb: a glass of light, redrawn at 12 fps ----
  const N = 46, oc = $('#orb canvas').getContext('2d'), os = new Surface(N, N), img = new ImageData(new Uint8ClampedArray(os.d.buffer), N, N); let orbT = -1, level = 0;
  const paintOrb = (t, fill, full, locked) => {
    os.d.fill(0); const c = 22.5, R = 17; level += (fill - level) * 0.3; const top = c + R - 2 * R * level;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x - c, dy = y - c, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (full && d > R + 2) { const ray = Math.sin(a * 8 + t * 1.6) > 0.55, len = R + 3 + (ray ? 3 + 2 * Math.sin(t * 6) : 0); if (d < len && ((x + y) & 1)) os.set(x, y, ray ? 'ffe27a' : 'ffb84c', 255); }
      if (d > R + 2.6) continue;
      if (d > R + 1.4) { os.set(x, y, '0c0618'); continue; } if (d > R - 0.6) { os.set(x, y, locked ? '5c5878' : full ? (dy < 0 ? 'fffbe0' : 'ffc850') : dy + dx < -8 ? 'ffe0a0' : dy > 4 ? '7c4a2c' : 'c8924c'); continue; } if (d > R - 1.8) { os.set(x, y, '0c0618'); continue; }
      const wave = top + Math.sin(x * 0.45 + t * 4) * 1.1 + Math.sin(x * 0.21 - t * 2.6) * 0.9;
      if (y < wave) { os.set(x, y, dx + dy < -15 && d > R - 5 ? '5c4c90' : d > 12 ? '1c1236' : '241844'); continue; }
      const depth = y - wave, sw = Math.sin(dx * 0.35 + t * 2.2 + Math.sin(dy * 0.3 - t * 1.7) * 2); let col = depth < 1.2 ? 'fffbe0' : sw > 0.72 ? 'ffe9a0' : sw > 0.1 ? 'ffc850' : depth > 18 ? 'd8783c' : 'f0a040'; if (full && sw > 0.4) col = 'fffbe0'; if (locked) col = depth < 1.2 ? 'c8c0e0' : sw > 0.1 ? '8880a8' : '6c6490'; os.set(x, y, col);
    }
    for (let i = 0; i < 5; i++) { const l = (t * 0.5 + i * 0.37) % 1, bx = c + Math.sin(i * 2.4 + t) * 9, by = c + R - 3 - l * 2 * R * level; if (by > top + 2) os.set(bx, by, 'ffffff'); }
    os.set(13, 13, 'ffffff'); os.set(14, 12, 'ffffff'); os.set(12, 14, 'fff0d0'); os.set(15, 11, 'fff0d0'); oc.putImageData(img, 0, 0);
  };

  let toastT = 0, plateT = 0, subT = 0, lag = 1, blag = 1, ext = false; const toasts = [], pt = {};
  const say = (text, cls = '') => { if (toasts.length > 2 || toasts.some((t) => t.text === text)) return; toasts.push({ text, cls }); };
  return {
    el, say,
    show(v) { el.classList.toggle('off', !v); },
    // A cutscene run from outside the sim (the opening): letterbox and Skip, like the reveal.
    cine(v) { ext = v; el.classList.toggle('cine', v); if (!v) el.querySelector('.cut .sub').className = 'sub'; },
    // A found item slides in on the left; a lieutenant's drop also gets a big name card in the middle.
    loot(it, big, salvaged) {
      const c = itemColor(it), q = el.querySelector('.lootq'), card = document.createElement('div'); card.className = 'lc'; card.style.setProperty('--rc', '#' + c);
      card.innerHTML = `${itemIcon(it)}<span><em>${salvaged ? 'Bag full: salvaged' : rarityName(it)}</em><b style="color:#${c}">${itemName(it)}</b></span>`; q.appendChild(card); while (q.children.length > 4) q.firstChild.remove(); setTimeout(() => card.remove(), 4200);
      if (big && it.r >= 3) { const n = document.createElement('div'); n.className = 'bigcard'; n.style.setProperty('--rc', '#' + c); n.innerHTML = `${itemIcon(it, 'big')}<em>${rarityName(it)}</em><b>${itemName(it)}</b>`; el.appendChild(n); setTimeout(() => n.remove(), 3200); }
    },
    say(text, cls = '') { toasts.push({ text, cls }); },
    plate(n, t, dur = 2.6, cls = '', line = '') { q.pn.textContent = n; q.pt.textContent = t; q.pl.textContent = line; q.plate.className = 'plate on ' + cls; plateT = dur; },
    rebuild() {
      const S = getSim().state; S.player.skills.forEach((s, i) => { q.sk[i].querySelector('u').style.backgroundImage = `url(${iconURL(SKILLS[s.id].icon, 'ffe9a0')})`; });
      q.pips.innerHTML = zoneData(S.zone.id).quota.map(() => '<i></i>').join(''); q.boons.innerHTML = ''; for (const k in last) delete last[k]; lag = blag = 1; toasts.length = 0; toastT = 0; q.toast.className = 'toast';
    },
    onEvent(e) {
      const S = getSim().state;
      if (e.t === 'surge') say(['', 'The dark answers', 'More of them now', 'It noticed', 'It is not asking any more', 'The whole street is awake'][e.stage] || 'The dark answers', 'bad');
      else if (e.t === 'lean') say('The dark leans in. Expand', 'bad'); else if (e.t === 'orbFull') say(S.mini ? 'The orb is full. Deal with him first' : document.body.classList.contains('touch') ? 'Orb full' : 'Orb full. Press E', 'good');
      else if (e.t === 'denied' && e.what === 'mini') say('He is holding the border shut', 'bad'); else if (e.t === 'denied' && e.what === 'orb' && !S.orb.full) say('Not enough spirit', '');
      else if (e.t === 'audit' && S.boss?.act === 'move') say(`Audited: ${e.items} items carried. ${e.n} columns`, 'bad');
      else if (e.t === 'fine') say(e.amount ? `Fined ${e.amount} coins. Grab them before they freeze` : 'Nothing to fine. Stamped instead', 'bad');
      else if (e.t === 'adjust' && e.n === 3) say('Adjustment: your controls flip in 3', 'bad'); else if (e.t === 'invert') say(e.on ? 'Controls inverted' : 'Controls restored', e.on ? 'bad' : 'good');
      else if (e.t === 'shadows') say('Hit the real shadow. Follow the spotlight', 'good');
      else if (e.t === 'line') { const c = el.querySelector('.cut'); c.querySelector('em').textContent = e.who || ''; c.querySelector('span').textContent = e.text; c.querySelector('.sub').className = 'sub on' + (e.who ? '' : ' nar') + (e.who === 'The Mimic' ? ' mim' : ''); subT = e.dur || 3; }
      else if (e.t === 'bossIntro') this.plate(e.name, e.title, e.dur, e.mini ? 'mini' : 'boss', e.line); else if (e.t === 'bossPhase' && S.boss?.def.phaseLines?.[e.phase]) say(S.boss.def.phaseLines[e.phase], 'bad');
      else if (e.t === 'bossGone' && e.mini) say('Evicted', 'good'); else if (e.t === 'level') { q.lv.parentNode.classList.remove('pop'); void q.lv.offsetWidth; q.lv.parentNode.classList.add('pop'); } else if (e.t === 'boon') { const L = S.run.boons; q.boons.innerHTML = L.slice(-14).map((b) => `<i class="ic" title="${BOONS[b.id].name}" style="--s:1;background-image:url(${iconURL(BOONS[b.id].icon, FAMILIES[BOONS[b.id].fam].color)});--t:#${TIER_COLOR[b.tier ?? 3]}"></i>`).join(''); }
    },
    update(dt) {
      const sim = getSim(), S = sim.state, P = S.player, st = S.stats, hp = Math.max(0, P.hp / st.maxHp), W = (n, v) => (n.style.transform = `scaleX(${v.toFixed(3)})`);
      lag = lag < hp ? hp : Math.max(hp, lag - dt * 0.45); W(q.hp, hp); W(q.lag, lag); W(q.sh, Math.min(1, P.shield / st.maxHp)); set('hp', `${Math.ceil(P.hp)}/${Math.round(st.maxHp)}`, (v) => { q.hpt.textContent = v; }); set('lv', P.level, (v) => { q.lv.textContent = v; }); W(q.xp, Math.min(1, P.xp / P.xpNeed)); set('coin', P.coins, (v) => { q.coin.textContent = v; });
      W(q.dv, P.dread / 100); set('dr', P.dread > 2 ? (P.dread >= 100 ? 2 : 1) : 0, (v) => { q.dread.className = 'bar dread' + (v ? ' on' : '') + (v === 2 ? ' max' : ''); }); q.dreadv.style.opacity = Math.max(0, (P.dread - 30) / 70).toFixed(2); q.low.style.opacity = hp < 0.35 && P.hp > 0 ? (0.5 + 0.4 * Math.sin(S.time * 6)).toFixed(2) : 0;
      const ready = sim.W.canExpand(), mode = S.over ? (S.over === 'won' ? 'won' : 'dead') : S.boss ? 'boss' : S.mini ? 'mini' : S.called ? 'call' : S.domain.phase !== 'idle' ? 'wave' : ready ? 'full' : 'orb'; set('mode', mode + (S.boss?.kind || ''), () => { q.obj.textContent = (S.zone.endless ? `Depth ${S.zone.depth} · ` : '') + (mode === 'boss' && S.boss?.def.obj || OBJ[mode]); el.dataset.mode = mode; });
      set('stage', S.stage, (v) => { [...q.pips.children].forEach((c, i) => { c.className = i < v ? 'on' : i === v ? 'cur' : ''; }); });
      orbT -= dt; if (orbT <= 0) { orbT = 1 / 12; paintOrb(S.time, S.domain.full ? 1 : S.orb.v / S.orb.need, ready, !!S.mini && S.orb.full); } set('ready', ready, (v) => q.orb.classList.toggle('ready', v)); set('spent', S.domain.full, (v) => q.orb.classList.toggle('spent', v));
      P.skills.forEach((s, i) => { const k = s.left > 0 ? s.left / s.cd : 0; set('s' + i, Math.round(k * 40), () => { q.sk[i].querySelector('.cd').style.height = k * 100 + '%'; q.sk[i].classList.toggle('rdy', k === 0); }); }); set('d', P.dashes > 0 ? 0 : Math.round((1 - P.dashT / st.dashCd) * 12), (v) => { q.dash.querySelector('.cd').style.height = (v / 12) * 100 + '%'; q.dash.classList.toggle('rdy', v === 0); });
      const b = S.reveal ? null : S.boss || S.mini; set('boss', b ? b.kind : '', (v) => { q.boss.classList.toggle('on', !!v); if (b) { q.bn.textContent = b.def.name; blag = 1; const at = b.def.phases.filter((p) => p.at > 0).map((p) => p.at); q.ticks.forEach((t, i) => { t.style.display = at[i] ? '' : 'none'; t.style.left = (at[i] || 0) * 100 + '%'; }); } });
      if (b) { const k = b.hp / b.maxHp; blag = Math.max(k, blag - dt * 0.2); W(q.bv, k); W(q.bl, blag); set('bimm', b.immune, (v) => q.boss.classList.toggle('imm', v)); }
      const sv = S.called || b ? null : (S.survivors || []).find((q) => q.state === 'wait'), tgt = S.called ? S.domain : b && !S.cine ? b : sv; let show = false;
      if (tgt) { const x = tgt.cx ?? tgt.x, z = tgt.cz ?? tgt.z; project(x, 1, z, pt); const m = 70, w = innerWidth, hh = innerHeight; if (pt.x < 10 || pt.x > w - 10 || pt.y < 10 || pt.y > hh - 10) { show = true; const a = Math.atan2(pt.y - hh / 2, pt.x - w / 2), k = Math.min((w / 2 - m) / Math.abs(Math.cos(a) || 1e-3), (hh / 2 - m) / Math.abs(Math.sin(a) || 1e-3)); q.finger.style.transform = `translate(${(w / 2 + Math.cos(a) * k).toFixed(0)}px,${(hh / 2 + Math.sin(a) * k).toFixed(0)}px) rotate(${a.toFixed(2)}rad)`; } } set('fin', show, (v) => q.finger.classList.toggle('on', v));
      // Name tags over gear lying in the street.
      const tags = el.querySelector('.tags'), drops = S.pickups.filter((p) => p.kind === 'item' && !p.pull); set('ntag', drops.map((p) => p.id).join(), () => { tags.innerHTML = drops.map((p) => `<span data-id="${p.id}" class="${p.big ? 'big' : ''}" style="color:#${itemColor(p.v)}">${itemName(p.v)}</span>`).join(''); });
      for (const t of tags.children) { const p = drops.find((d) => d.id === +t.dataset.id); if (!p) continue; project(p.x, p.big ? 2.9 : 1.9, p.z, pt); t.style.transform = `translate(${pt.x | 0}px,${pt.y | 0}px) translate(-50%,-100%)`; }
      if (plateT > 0 && (plateT -= dt) <= 0) q.plate.className = 'plate';
      if (subT > 0 && (subT -= dt) <= 0) el.querySelector('.cut .sub').className = 'sub';
      set('cut', ext ? 2 : S.reveal ? (S.reveal.t > 1 ? 2 : 1) : 0, (v) => { el.querySelector('.cut').className = 'cut' + (v ? ' on' : '') + (v === 2 ? ' skp' : ''); });
      if (toastT > 0) { if ((toastT -= dt) <= 0) q.toast.className = 'toast'; } else if (toasts.length && !S.cine) { const t = toasts.shift(); q.toast.textContent = t.text; q.toast.className = 'toast on ' + t.cls; toastT = 2.1; }
    },
  };
}
