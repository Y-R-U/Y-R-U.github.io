import { unlinkMinutes } from '../sim/game_state.js';
import { ROOM_TIER } from '../data/rooms.js';
import { DISTRICT_NAMES } from './districts.js';
import { HOME } from '../world/home.js';
import { SOCKET_LAYOUT } from '../world/socket.js';
import { SALON_LAYOUT } from '../world/salon.js';
import { SHOWROOM_LAYOUT } from '../world/showroom.js';
import { socketOpenAt } from '../data/socket.js';
import { ROOM_SPECS } from '../world/capsule.js';
import * as THREE from 'three';
import { HUMAN_PLACES } from './humanside.js';

// Sandbox home loop (docs/SANDBOX.md §4–5): ⌂ Unlink home, sleep, rent toasts, the room terminal (upgrades + letting), head out.
export function createSandboxHome(G, { world, ui, audio, player, overlay, rig }) {
  const sim = G.sim, sb = sim.state.sandbox;
  let t = 0, shown, preview = null, viewing = null;
  const subs = [];
  const atHome = () => world.district?.id === 'home';
  const inSocket = () => world.district?.id === 'socket';
  const socketFrom = () => sb.socket?.from || 'aurum_plaza';
  const VENUE_LAYOUT = { salon: SALON_LAYOUT, showroom: SHOWROOM_LAYOUT };
  const venueFrom = () => (VENUE_LAYOUT[world.district?.id] ? sb.venue?.from || (world.district.id === 'salon' ? 'brightline' : 'aurum_plaza') : null);
  const tierDef = () => ROOM_TIER[sb.room.tier] || ROOM_TIER.capsule;
  const nightsText = (n) => (n > 0 ? `${n} prepaid night${n === 1 ? '' : 's'} left` : sb.rentDebt ? `Rent owed: ${sb.rentDebt} cr` : `Rent ${sim.roomRent()} cr a night`);
  const syncHome = () => { const r = sim.roomState(); Object.assign(HOME.sandbox, { tier: preview || r.tier, look: r.look }); };

  function minutes() {
    const homeD = sim.homeDistrict();
    if (inSocket()) return unlinkMinutes(socketFrom(), 0, homeD);
    if (venueFrom()) return unlinkMinutes(venueFrom(), 0, homeD);
    const id = world.district?.id;
    if (id === 'stacks' && homeD === 'stacks') { const h = world.spawnPoints.home; return unlinkMinutes(id, h ? Math.hypot(h.x - player.pos.x, h.z - player.pos.z) : 0, homeD); }
    const r = world.spawnPoints.relay || world.spawnPoints.player;
    return unlinkMinutes(id, r ? Math.hypot(r.x - player.pos.x, r.z - player.pos.z) : 0, homeD);
  }
  const canUnlink = () => G.state === 'free' && !atHome() && !G.human?.form && !HUMAN_PLACES.has(world.district?.id) && !G.runner.active && !G.fighting && !G.districts.busy && !G.frames.busy
    && !ui.dialogue.open && !ui.panel.current && !overlay.cardOpen;

  function dock() { const pc = sim.playerCombatant(); pc.hp = pc.stats.hp; pc.shield = pc.stats.shield; }
  function wakeToast(sub) { waking = false; ui.toast(`Home · ${tierDef().label}`, 'info', { sub, ms: 3400 }); setTimeout(botsSummary, 1500); setTimeout(kioskSummary, 2600); setTimeout(propertySummary, 3700); }
  const hm = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${Math.round(m % 60)}m` : ''}` : `${Math.round(m)}m`);
  function botsSummary() {
    const w = sim.botsWake();
    if (!w) return;
    const broken = sim.botsState().bots.filter((b) => b.unpaid);
    const bits = [w.worked < w.min - 1 ? `Worked ${hm(w.worked)} of ${hm(w.min)} away${w.worked ? '' : ' · away queue empty, it refills as you play'}` : `Worked all ${hm(w.min)}`,
      w.breaks ? `${w.breaks} breakdown${w.breaks > 1 ? 's' : ''}${w.fixCr ? ` (−${w.fixCr} cr repairs)` : ''}` : null,
      broken.length ? `${broken.map((b) => b.name).join(', ')} broken · repair at the room terminal` : null].filter(Boolean);
    ui.toast(`Bots: ${w.jobs} job${w.jobs === 1 ? '' : 's'} · ${w.cr >= 0 ? '+' : '−'}${Math.abs(w.cr)} cr`, broken.length ? 'warn' : 'gold', { sub: bits.join(' · '), ms: 5200 });
  }

  function kioskSummary() {
    const w = sim.kioskWake();
    if (!w || !(w.jobs || w.fails || w.fees || w.upkeep || w.owed)) return;
    const bits = [w.worked < w.min - 1 ? `Riders worked ${hm(w.worked)} of ${hm(w.min)} away` : `Riders worked all ${hm(w.min)}`,
      w.fails ? `${w.fails} failed${w.lost ? ` (−${w.lost} cr in fees)` : ''}` : null, w.upkeep ? `upkeep −${w.upkeep} cr` : null,
      w.owed ? `${w.owed} cr upkeep owed · pickups stopped` : null].filter(Boolean);
    const net = w.cr - w.upkeep;
    ui.toast(`Kiosk: ${w.jobs} job${w.jobs === 1 ? '' : 's'} · ${net >= 0 ? '+' : '−'}${Math.abs(net)} cr`, w.owed || w.fails > w.jobs ? 'warn' : 'gold', { sub: bits.join(' · '), ms: 5200 });
  }

  function request() {
    if (!canUnlink()) return;
    if (sb.unlinkAsk) { ui.hud.unlinkCard(minutes()); return; }
    go();
  }
  async function go(o = {}) {
    if (o.never) sb.unlinkAsk = false;
    if (!canUnlink()) return;
    if (sim.state.factions.heat >= 3) { ui.toast('Not with Wardens on you', 'bad', { sub: 'Lose some Heat first' }); audio.sfx('ui_deny'); return; }
    const from = inSocket() ? socketFrom() : venueFrom() || world.district.id, min = minutes();
    preview = null; syncHome();
    if (!await G.districts.travel('home', { via: 'door', spawn: 'pad', quiet: true })) return;
    waking = true;
    const r = sim.unlink(from, min);
    G.body?.wake();
    dock();
    wakeToast(`${r.clock.label} · ${min} min home · ${nightsText(sb.nightsPrepaid)}`);
    sim.save();
    G.log.push(`unlink ${from} ${min}m`);
  }
  async function enterDoor() {
    if (tierDef().district !== 'stacks') { ui.toast('Lullaby Rest', 'info', { sub: `You moved out · home is your ${tierDef().name}` }); return; }
    preview = null; syncHome();
    if (!await G.districts.travel('home', { via: 'door', quiet: true })) return;
    waking = true;
    sim.unlink('stacks', 0);
    G.body?.wake();
    wakeToast(nightsText(sb.nightsPrepaid));
    sim.save();
  }
  // letting agency (S7): a viewing is the home built as that tier, entered by fade from Aurum; nothing in the sim changes
  function agency() { ui.panel.open('room', panelData('letting')); }
  async function view(id) {
    if (G.runner.active) { ui.toast('Finish your contract first', 'warn'); return; }
    preview = id; viewing = id; syncHome();
    ui.panel.close();
    if (!await G.districts.travel('home', { via: 'fade', spawn: 'player', quiet: true })) { preview = viewing = null; syncHome(); return; }
    viewing = id; preview = id;
    ui.toast(`Viewing · ${ROOM_TIER[id].name}`, 'info', { sub: 'The room terminal moves you in · the door takes you back to the agency', ms: 3800 });
  }
  async function endViewing() {
    if (!await G.districts.travel('aurum_plaza', { via: 'fade', spawn: 'agency', quiet: true })) return;
    ui.toast('Letting agency', 'info', { sub: 'Back in Aurum Plaza' });
  }
  async function leave() {
    if (viewing) { endViewing(); return; }
    const unlocked = (d) => (world.districts || []).includes(d) && sim.state.districts.unlocked.includes(d);
    const homeD = sim.homeDistrict();
    const want = sb.from && unlocked(sb.from) ? sb.from : unlocked(homeD) ? homeD : 'aurum_plaza';
    if (!await G.districts.travel(want, { via: 'door', spawn: want === 'stacks' && homeD === 'stacks' ? 'home' : 'relay', quiet: true })) return;
    sim.leaveHome();
    ui.toast(DISTRICT_NAMES[want] || want, 'info', { sub: 'Linked back in' });
    sim.save();
  }
  async function sleep() {
    if (viewing) { ui.toast('Just a viewing', 'info', { sub: 'Move in from the room terminal to sleep here' }); return; }
    waking = true;
    const r = sim.sleep();
    if (!r.ok) { waking = false; ui.toast('Not with a contract open', 'warn'); return; }
    dock();
    audio.sfx('power_down', { vol: 0.4 });
    await overlay.card([tierDef().label.toUpperCase(), `${r.clock.label}`, nightsText(sb.nightsPrepaid)], 2200);
    G.body?.wake();
    wakeToast(`Morning, ${sim.state.player.name}. ${nightsText(sb.nightsPrepaid)}`);
    sim.save();
  }

  // The Socket (S5): door-slide + fade in from Aurum, the bar, the booths, the regulars
  const hh = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:00`;
  async function enterSocket() {
    if (G.runner.active) { ui.toast('Finish your contract first', 'warn'); return; }
    const c = sim.sandboxClock(), st = sim.socketState();
    if (!socketOpenAt(c.minute)) { ui.toast('The Socket · closed', 'info', { sub: `Opens at ${hh(st.hours[0])} · it's ${c.hhmm}. The booths need their beauty sleep too.`, ms: 3200 }); audio.sfx('ui_deny'); return; }
    sim.socketEnter(world.district.id);
    if (!await G.districts.travel('socket', { via: 'fade', spawn: 'relay', quiet: true })) { sim.socketLeave(); return; }
    ui.toast('The Socket', 'info', { sub: `Charging lounge · open till ${hh(st.hours[1])}${st.active ? '' : ' · ask Ozzy at the bar for a taste-feed'}`, ms: 3200 });
    ownerNote('socket');
    sim.save();
  }
  async function leaveSocket() {
    const to = (world.districts || []).includes(socketFrom()) ? socketFrom() : 'aurum_plaza';
    if (!await G.districts.travel(to, { via: 'fade', spawn: 'socket', quiet: true })) return;
    sim.socketLeave();
    sim.save();
  }
  function bar() { ui.panel.open('socket', sim.socketState()); }
  async function charge() {
    const r = sim.socketCharge();
    if (!r.ok) { ui.toast(r.reason === 'full' ? 'Fully charged already' : r.reason === 'credits' ? `Need ${r.need} cr` : r.reason === 'limit' ? 'Booths are cooling down' : 'Can\'t charge', r.reason === 'full' ? 'info' : 'warn', { sub: r.reason === 'full' ? 'Come back after a fight' : r.reason === 'limit' ? `${r.perDay} charges a day · back after 06:00` : '' }); if (r.reason !== 'full') audio.sfx('ui_deny'); return; }
    dock();
    const b = world.interactables?.find((i) => i.id === 'booth'); if (b && r.left < 1) b.label = 'Booths cooling down';
    audio.sfx('power_down', { vol: 0.35 });
    await overlay.card(['CHARGING', `${r.minutes} minutes in the booth`, 'Frame repaired · cells full'], 1500);
    ui.toast(`Charged · −${r.cost} cr`, 'good', { sub: `${r.clock.hhmm} · good as new · ${r.left} left today`, ms: 2400 });
    sim.save();
  }
  const LINES = {
    reg_juno: ['Rain on Tin. Every night. Don\'t judge me.', 'My body\'s asleep in Brightline. I like to think she\'s dreaming of this view.', 'Tip Ozzy. He remembers.'],
    reg_pim: ['Booth three hums a B-flat. Nobody believes me.', 'First week out? Get the Stew. Trust me.', 'I used to race couriers. Now I race the charge bar.'],
    reg_tess: ['Hold on, my bots are filing a complaint.', 'The monorail goes past every twenty-six seconds. I counted. Twice.', 'Citrus Spark before a job. Every time.'],
  };
  const said = {};
  function regular(n) {
    const lines = LINES[n.id];
    if (!lines) return;
    const i = said[n.id] = ((said[n.id] ?? -1) + 1) % lines.length;
    overlay.subtitle(n.label.split(' · ')[0], lines[i], 3800);
    n.bot?.play?.('talk', { loop: true });
    setTimeout(() => n.bot?.play?.(n.sit ? 'sit' : n.anim || 'idle', { loop: true }), 3800);
  }
  subs.push(ui.on('socket:buy', ({ id }) => {
    const r = sim.buyFeed(id);
    if (!r.ok) { ui.toast(r.reason === 'credits' ? `Need ${r.need} cr` : r.reason === 'closed' ? 'Last orders were at 04:00' : 'Can\'t do that', 'warn'); audio.sfx('ui_deny'); return; }
    audio.sfx('credits', { vol: 0.5 });
    ui.toast(`${r.feed.name} · sent down the Link`, 'gold', { sub: `${r.topped ? 'Topped up · ' : r.replaced ? `Replaces ${r.replaced.name} · ` : ''}${r.feed.tag} for ${r.feed.hours} h`, ms: 3000 });
    sim.save();
    if (ui.panel.current === 'socket') ui.panel.update(sim.socketState());
  }));
  sim.on('feed:end', (p) => ui.toast(`${p.name} wore off`, 'info', { sub: 'The Socket has more', ms: 2400 }));

  // rebuild the room in place (behind the open panel) so a purchase shows up at once
  function rebuild({ spawn = null } = {}) {
    if (!atHome()) return;
    syncHome();
    const x = player.pos.x, z = player.pos.z, h = player.yaw ?? Math.PI;
    world.loadDistrict('home');
    const p = spawn ? world.spawnPoints[spawn] : null;
    const b = HOME.layout.bounds, nx = p ? p.x : Math.min(b.x1 - 0.3, Math.max(b.x0 + 0.3, x)), nz = p ? p.z : Math.min(b.z1 - 0.3, Math.max(b.z0 + 0.3, z));
    const q = G.nav?.nearest?.(nx, nz) || { x: nx, z: nz };
    player.teleport(q.x, q.z, p ? Math.PI : h);
    rig.target.copy(player.pos); rig.snap();
  }
  const panelData = (tab) => ({ ...sim.roomState(), body: sim.bodyState(), bots: sim.botsState(), kiosk: sim.kioskState(), prop: sim.propertyState(), ex: sim.exchangeState(), preview, tab, agency: !atHome() || !!viewing, viewing });
  const exData = () => ({ ex: sim.exchangeState(), prop: sim.propertyState() });
  function terminal(tab) { ui.panel.open('room', panelData(viewing ? 'letting' : tab)); }
  function brokerage() { ui.panel.open('bots', sim.botsState()); }
  function kiosk() { ui.panel.open('kiosk', sim.kioskState()); }
  function exchange() { ui.panel.open('exchange', exData()); }
  function refreshPanel(live) {
    const cur = ui.panel.current, put = (d) => (live ? ui.panel.refresh(d) : ui.panel.update(d));
    if (cur === 'room') put(panelData());
    else if (cur === 'bots') put(sim.botsState());
    else if (cur === 'kiosk') put(sim.kioskState());
    else if (cur === 'exchange') put(exData());
  }
  const deny = (r) => {
    ui.toast(r.reason === 'credits' ? `Need ${r.need} cr` : r.reason === 'level' ? `Opens at level ${r.level}` : r.reason === 'slots' ? 'Your dock is full' : r.reason === 'max' ? 'Already maxed' : r.reason === 'rep' ? `Needs Trusted (${r.need}) with a faction` : r.reason === 'tier' ? 'Upgrade the kiosk for that tier' : r.reason === 'running' ? 'A rider is already on it' : 'Can\'t do that', 'warn');
    audio.sfx('ui_deny');
  };
  const botAct = (fn, ok) => (p) => { const r = fn(p); if (!r.ok) { deny(r); return; } ok?.(r, p); audio.sfx('credits', { vol: 0.5 }); sim.save(); refreshPanel(); };
  subs.push(ui.on('bots:buy', botAct(({ id }) => sim.buyBot(id), (r) => ui.toast(`${r.model.name} · ${r.bot.name}`, 'good', { sub: 'Out on its first job already', ms: 2600 }))));
  subs.push(ui.on('bots:up', botAct(({ uid, key }) => sim.upgradeBot(uid, key), (r, p) => ui.toast(`${r.bot.name}: ${p.key === 'spd' ? 'Speed' : 'Reliability'} ${r.lv}`, 'good', { ms: 1800 }))));
  subs.push(ui.on('bots:fix', botAct(({ uid }) => sim.repairBot(uid), (r) => ui.toast(`${r.bot.name} repaired`, 'good', { sub: 'Back to work after the workshop', ms: 2000 }))));
  subs.push(ui.on('bots:sell', botAct(({ uid }) => sim.sellBot(uid), (r) => ui.toast(`Sold · +${r.credits} cr`, 'info', { ms: 1800 }))));
  subs.push(ui.on('bots:dock', botAct(() => sim.upgradeDock(), (r) => { rebuild(); ui.toast(r.dock.name, 'good', { sub: `Room for ${r.dock.slots} bots`, ms: 2200 }); })));
  subs.push(ui.on('kiosk:lease', botAct(() => sim.leaseKiosk(), (r) => { relabelKiosk(); ui.toast(r.first ? `${r.level.name} · leased` : r.level.name, 'good', { sub: r.first ? 'Pick a lead and post it · riders queue at the kiosk' : `${r.level.slots} slots · ${r.level.upkeep} cr a day`, ms: 3000 }); })));
  subs.push(ui.on('kiosk:post', botAct(({ uid, mode }) => sim.postKiosk(uid, mode), (r) => ui.toast(`Posted · ${r.job.type}`, 'good', { sub: r.fee ? `Lead sourced for ${r.fee} cr · waiting for a rider` : 'On commission · waiting for a rider', ms: 2400 }))));
  subs.push(ui.on('kiosk:repeat', botAct(({ i }) => sim.kioskSlot(i, 'repeat'))));
  subs.push(ui.on('kiosk:cancel', botAct(({ i }) => sim.kioskSlot(i, 'cancel'), (r) => ui.toast('Job taken down', 'info', { sub: r.refund ? `+${r.refund} cr fee back` : '', ms: 1800 }))));
  subs.push(ui.on('kiosk:pay', botAct(() => sim.payKiosk(), (r) => ui.toast(`Upkeep paid · −${r.paid} cr`, 'info', { sub: 'Riders are picking up again', ms: 2200 }))));
  // S10 property + the Exchange
  const pdeny = (r) => { ui.toast(r.reason === 'credits' ? `Need ${r.need} cr` : r.reason === 'level' ? `Opens at level ${r.level}` : r.reason === 'max' ? 'You own the most you can' : r.reason === 'none' ? 'None to sell' : 'Can\'t do that', 'warn'); audio.sfx('ui_deny'); };
  const pAct = (fn, ok) => (p) => { const r = fn(p); if (!r.ok) { pdeny(r); return; } ok?.(r, p); audio.sfx('credits', { vol: 0.45 }); sim.save(); refreshPanel(); };
  subs.push(ui.on('prop:trade', pAct(({ id, qty }) => sim.exchangeTrade(id, qty), (r, p) => ui.toast(`${r.qty > 0 ? 'Bought' : 'Sold'} ${Math.abs(r.qty)} ${p.id} @ ${r.price}`, r.qty > 0 ? 'info' : 'gold', { sub: r.qty > 0 ? `−${r.value + r.fee} cr incl. ${r.fee} fee` : `+${r.value - r.fee} cr after ${r.fee} fee · ${r.pl >= 0 ? '+' : '−'}${Math.abs(r.pl)} on the trade`, ms: 2200 }))));
  subs.push(ui.on('prop:sbuy', pAct(({ id }) => sim.buyShare(id), (r) => ui.toast(`${r.venue.name} · ${Math.round(r.own * 100)}% yours`, 'good', { sub: `−${r.price} cr · dividends every morning · ${Math.round(r.venue.perk * 100)}% off ${r.venue.perkWhat}`, ms: 3200 }))));
  subs.push(ui.on('prop:ssell', pAct(({ id }) => sim.sellShare(id), (r) => ui.toast(`Sold 10% of ${r.venue.name}`, 'info', { sub: `+${r.credits} cr${r.own ? ` · ${Math.round(r.own * 100)}% left` : ''}`, ms: 2400 }))));
  subs.push(ui.on('prop:let', pAct(({ id }) => sim.letRoom(id), (r) => ui.toast(`${r.tier.name} · on the market`, 'good', { sub: `−${r.cost} cr to re-lease and furnish · the agency finds tenants overnight`, ms: 3200 }))));
  subs.push(ui.on('prop:unlet', pAct(({ id }) => sim.unletRoom(id), (r) => ui.toast(`${r.tier.name} · lease given up`, 'info', { sub: 'No more rent or lease on it', ms: 2400 }))));
  const OWNER = { socket: 'Ozzy waves you past the queue', salon: 'Vee has your swatches ready', showroom: 'Dov nods at the owner\'s plaque' };
  function ownerNote(id) {
    const own = sb.prop?.shares[id];
    if (own) setTimeout(() => ui.toast(`Part-owner · ${Math.round(own * 100)}%`, 'gold', { sub: `${OWNER[id]} · ${Math.round(sim.venuePerk(id) * 100)}% off here`, ms: 3000 }), 1800);
  }
  let waking = false;
  function propertySummary() {
    const w = sim.propertyWake();
    if (!w) return;
    const net = w.rent + w.div - w.bills - w.lease;
    const bits = [w.rent || w.lease ? `rent ${w.rent - w.lease - w.bills >= 0 ? '+' : '−'}${Math.abs(w.rent - w.lease - w.bills)} cr after the lease${w.bills ? ` and ${w.bills} in repairs` : ''}` : null,
      w.div ? `dividends +${w.div} cr` : null, w.ex ? `stocks ${w.ex >= 0 ? '+' : '−'}${Math.abs(w.ex)} cr on paper` : null,
      ...w.moved.slice(0, 2), w.issues[0] || null, w.events[0] || null, w.lapsed.length ? `${w.lapsed.length} lease${w.lapsed.length > 1 ? 's' : ''} lapsed (couldn't pay)` : null].filter(Boolean);
    ui.toast(w.rent || w.div || w.lease ? `Property: ${net >= 0 ? '+' : '−'}${Math.abs(net)} cr` : 'Property', w.lapsed.length || net < 0 ? 'warn' : 'gold', { sub: bits.join(' · '), ms: 5600 });
  }
  sim.on('property', (p) => { if (p.lines && !waking) setTimeout(propertySummary, 400); });
  sim.on('kiosk:upkeep', (k) => { if (k.owed) ui.toast(`Kiosk upkeep owed: ${k.owed} cr`, 'warn', { sub: 'Riders stop picking up until it\'s paid', ms: 3600 }); });
  subs.push(ui.on('bots:name', ({ uid, name }) => { if (sim.renameBot(uid, name).ok) sim.save(); }));

  subs.push(ui.on('room:buy', ({ id }) => {
    const r = sim.buyRoomItem(id);
    if (!r.ok) { ui.toast(r.reason === 'credits' ? `Need ${r.need} cr` : 'Already yours', 'warn'); audio.sfx('ui_deny'); return; }
    rebuild();
    ui.toast(r.item.name, 'good', { sub: 'In your room now · moves with you', ms: 2200 });
    sim.save();
    refreshPanel();
  }));
  subs.push(ui.on('room:preview', ({ id }) => {
    if (!ROOM_TIER[id]) return;
    if (!atHome()) { if (world.district?.id === 'aurum_plaza') view(id); return; }
    if (viewing) { preview = viewing = id; rebuild({ spawn: 'player' }); ui.panel.close(); ui.toast(`Viewing · ${ROOM_TIER[id].name}`, 'info', { ms: 2400 }); return; }
    preview = id === sb.room.tier ? null : id;
    rebuild({ spawn: 'player' });
    ui.panel.close();
    ui.toast(preview ? `Preview · ${ROOM_TIER[id].name}` : 'Your room', 'info', { sub: preview ? 'Look around · the room terminal moves you in or takes you back' : '', ms: 3600 });
  }));
  subs.push(ui.on('room:mirror', async () => {
    if (!atHome() || viewing || !G.body) return;
    ui.panel.close();
    const was = G.state; G.state = 'intro'; player.frozen = true; player.setTarget(null);
    try { if (await G.body.creator()) ui.toast('Looking good', 'good', { sub: 'Your body in the rig wears it now', ms: 2200 }); }
    finally { G.state = was === 'intro' ? 'free' : was; player.frozen = false; }
  }));
  subs.push(ui.on('room:back', () => { if (viewing) { ui.panel.close(); endViewing(); return; } preview = null; rebuild({ spawn: 'player' }); refreshPanel(); }));
  subs.push(ui.on('room:move', ({ id }) => {
    const prevTier = sb.room.tier, r = sim.moveRoom(id);
    if (!r.ok) {
      ui.toast(r.reason === 'story' ? 'Opens once you have finished Story mode' : r.reason === 'level' ? `Opens at level ${r.level}` : r.reason === 'credits' ? `Need ${r.need} cr more` : r.reason === 'contract' ? 'Finish your contract first' : 'Can\'t move there', 'warn');
      audio.sfx('ui_deny'); return;
    }
    const wasViewing = viewing;
    preview = viewing = null;
    if (wasViewing) sim.unlink('aurum_plaza', 0);
    if (atHome()) rebuild({ spawn: 'player' });
    ui.panel.close();
    audio.sfx('contract_accept', { vol: 0.6 });
    const bits = [r.deposit ? `Deposit −${r.deposit} cr` : null, r.refund ? `+${r.refund} cr for unused capsule nights` : null, `${r.tier.rent} cr a night`].filter(Boolean);
    ui.sting?.(`Home · ${r.tier.name}`, bits.join(' · '), 'unlock', 3200);
    if (r.wasLet) setTimeout(() => ui.toast('Your tenant moved out', 'info', { sub: 'You live here again, so the letting ended', ms: 2600 }), 3400);
    else if (prevTier !== 'capsule' && sim.state.player.level >= 8) setTimeout(() => ui.toast('Keep your old room?', 'info', { sub: 'Let it out from the Property tab at the room terminal or the letting agency', ms: 3600 }), 3400);
    sim.save();
  }));

  sim.on('rent', (p) => {
    if (p.prepaid) return;
    if (p.debt) { ui.toast(`Rent owed: ${p.debt} cr`, 'warn', { sub: 'Added to the next night\'s bill', ms: 3600 }); audio.sfx('ui_deny'); }
    else ui.toast(`Rent −${p.paid} cr`, 'info', { sub: `A night at your ${tierDef().name.toLowerCase()}` });
  });
  const relabelKiosk = () => { const k = world.interactables?.find((i) => i.id === 'ckiosk'); if (k) k.label = sim.kioskState().leased ? 'Your contract kiosk' : 'Contract kiosk · for lease'; };
  const relabel = () => { const d = world.interactables?.find((i) => i.id === 'home'); if (d) d.label = tierDef().district === 'stacks' ? `${tierDef().label} · home` : 'Lullaby Rest'; };
  function frame(id) {
    if (id === 'home') {
      const L = HOME.layout;
      Object.assign(rig, { bounds: L.cam, anchor: L.anchor, lookLift: 0.5, view: { l: { yaw: 0, pitchBias: -14, distScale: L.dist }, p: { yaw: -0.6, pitchBias: 4, distScale: L.distP } } });
    } else if (id === 'socket') {
      const L = SOCKET_LAYOUT;
      Object.assign(rig, { bounds: L.cam, anchor: L.anchor, lookLift: 0.6, view: { l: { yaw: 0, pitchBias: -12, distScale: L.dist }, p: { yaw: -0.22, pitchBias: 6, distScale: L.distP } } });
    } else if (VENUE_LAYOUT[id]) {
      const L = VENUE_LAYOUT[id];
      Object.assign(rig, { bounds: L.cam, anchor: L.anchor, lookLift: 0.6, view: { l: { yaw: 0, pitchBias: -12, distScale: L.dist }, p: { yaw: -0.22, pitchBias: 6, distScale: L.distP } } });
    } else Object.assign(rig, { bounds: null, anchor: null, lookLift: 0, view: null });
  }
  const off = world.onDistrict?.((w, id) => {
    if (id !== 'home' && !HUMAN_PLACES.has(id)) { sim.leaveHome(); viewing = null; if (preview) { preview = null; syncHome(); } }
    if (id !== 'socket') sim.socketLeave();
    else { const b = world.interactables?.find((i) => i.id === 'booth'); if (b) { const c = sim.socketState().charge; b.label = c.left > 0 ? `Charge · ${c.cost} cr` : 'Booths cooling down'; } }
    if (id === 'stacks') relabel();
    if (id === 'aurum_plaza') relabelKiosk();
    if (look) { if (rig.fixed === look.cur) rig.fixed = null; look = null; ui.root?.classList.remove('hf-looking'); if (player.actor?.root) player.actor.root.visible = true; }
    ui.hud.lookout?.(id === 'home' ? 'out' : null);
    frame(id);
  });
  relabel(); relabelKiosk(); frame(world.district?.id); ui.hud.lookout?.(atHome() ? 'out' : null);

  // "Look out" (S8): ease the camera to a low pose facing the window and back
  let look = null;
  const ease = (u) => u * u * (3 - 2 * u);
  const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
  function windowPose() {
    const tier = ROOM_SPECS[HOME.sandbox?.tier] ? HOME.sandbox.tier : 'capsule', s = ROOM_SPECS[tier], [w0, w1, wy0, wy1] = s.win, cam = world.camera;
    const portrait = cam.aspect < 1, fov = portrait ? 74 : 50, vt = Math.tan(fov * Math.PI / 360), ht = vt * cam.aspect;
    const dW = (w1 - w0) * 0.5 * 0.94 / ht, dH = (Math.min(wy1, s.RH - 0.2) - wy0) * 0.5 * 1.08 / vt;
    const d = Math.min(s.RZ * 2 - 0.45, Math.max(1.6, portrait ? dH : Math.max(dW * 0.86, dH)));
    // portrait sees one pane: step off the centre mullion
    const mull = s.mull || (tier === 'capsule' ? 2 : tier === 'studio' ? 3 : 4);
    const y = Math.max(1.25, Math.min(1.75, (wy0 + wy1) * 0.45)), wc = (w0 + w1) / 2 + (portrait && mull % 2 === 0 ? (w1 - w0) / mull / 2 : 0);
    return { pos: new THREE.Vector3(wc, y, -s.RZ + d), look: new THREE.Vector3(wc, y + 0.5, -s.RZ - 8), fov };
  }
  function camPose() {
    const c = world.camera, dir = c.getWorldDirection(new THREE.Vector3());
    return { pos: c.position.clone(), look: c.position.clone().addScaledVector(dir, 8), fov: c.fov };
  }
  const setLooking = (on) => { ui.hud.lookout?.(atHome() ? (on ? 'back' : 'out') : null); ui.root?.classList.toggle('hf-looking', !!on); if (player.actor?.root) player.actor.root.visible = !on; };
  function lookOut() {
    if (!atHome()) return;
    if (look && look.dir > 0) { lookBack(); return; }
    if (G.state !== 'free' || ui.panel.current) return;
    player.setTarget(null);
    look = { dir: 1, u: look ? look.u : 0, from: look?.from || camPose(), to: windowPose(), cur: { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 50 }, yaw: 0, pitch: 0, ty: 0, tp: 0 };
    const L = look;
    look.cur.drag = (dx, dy) => { const k = 0.0032 * L.cur.fov / 60; L.ty = clampN(L.ty + dx * k, -0.32, 0.32); L.tp = clampN(L.tp + dy * k, -0.16, 0.2); };
    rig.fixed = look.cur;
    setLooking(true);
  }
  function lookBack() { if (look) { look.dir = -1; setLooking(false); if (player.actor?.root) player.actor.root.visible = true; } }
  function lookStep(dt) {
    if (!look) return;
    if (look.dir > 0 && (!atHome() || player.moving || ui.panel.current || G.state !== 'free')) lookBack();
    look.u = Math.min(1, Math.max(0, look.u + look.dir * dt / 0.9));
    if (look.dir > 0 && look.u < 1) look.to = windowPose();
    const e = ease(look.u), c = look.cur;
    c.pos.lerpVectors(look.from.pos, look.to.pos, e); c.look.lerpVectors(look.from.look, look.to.look, e); c.fov = look.from.fov + (look.to.fov - look.from.fov) * e;
    const a = 1 - Math.exp(-dt * 8);
    look.yaw += (look.ty - look.yaw) * a; look.pitch += (look.tp - look.pitch) * a;
    if (look.yaw || look.pitch) {
      const v = c.look.clone().sub(c.pos), r = v.length(), h = Math.hypot(v.x, v.z);
      const yaw = Math.atan2(v.x, v.z) + look.yaw * e, pit = Math.atan2(v.y, h) + look.pitch * e;
      c.look.set(c.pos.x + Math.sin(yaw) * Math.cos(pit) * r, c.pos.y + Math.sin(pit) * r, c.pos.z + Math.cos(yaw) * Math.cos(pit) * r);
    }
    if (look.dir < 0 && look.u <= 0) { if (rig.fixed === c) rig.fixed = null; look = null; setLooking(false); }
  }

  let liveT = 1;
  function update(dt) {
    lookStep(dt);
    if ((liveT -= dt) <= 0) { liveT = 1; if (G.state === 'free' && !sim.state.contract && !viewing && !preview) refreshPanel(true); }
    if ((t -= dt) > 0) return;
    t = 0.25;
    const m = canUnlink() ? minutes() : null;
    if (m !== shown) { shown = m; ui.hud.unlink(m); }
  }

  return { reframe: () => frame(world.district?.id), ownerNote, lookOut, get looking() { return !!look; }, request, go, enterDoor, leave, sleep, terminal, brokerage, kiosk, exchange, agency, get viewing() { return viewing; }, enterSocket, leaveSocket, bar, charge, regular, update, minutes, get preview() { return preview; }, dispose: () => { off?.(); frame(null); if (look && rig.fixed === look.cur) rig.fixed = null; ui.root?.classList.remove('hf-looking'); ui.hud.lookout?.(null); for (const u of subs) u?.(); } };
}
