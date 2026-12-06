import { unlinkMinutes } from '../sim/game_state.js';
import { ROOM_TIER } from '../data/rooms.js';
import { DISTRICT_NAMES } from './districts.js';
import { HOME } from '../world/home.js';
import { SOCKET_LAYOUT } from '../world/socket.js';
import { socketOpenAt } from '../data/socket.js';

// Sandbox home loop (docs/SANDBOX.md §4–5): ⌂ Unlink home, sleep, rent toasts, the room terminal (upgrades + letting), head out.
export function createSandboxHome(G, { world, ui, audio, player, overlay, rig }) {
  const sim = G.sim, sb = sim.state.sandbox;
  let t = 0, shown, preview = null, viewing = null;
  const subs = [];
  const atHome = () => world.district?.id === 'home';
  const inSocket = () => world.district?.id === 'socket';
  const socketFrom = () => sb.socket?.from || 'aurum_plaza';
  const tierDef = () => ROOM_TIER[sb.room.tier] || ROOM_TIER.capsule;
  const nightsText = (n) => (n > 0 ? `${n} prepaid night${n === 1 ? '' : 's'} left` : sb.rentDebt ? `Rent owed: ${sb.rentDebt} cr` : `Rent ${sim.roomRent()} cr a night`);
  const syncHome = () => { const r = sim.roomState(); Object.assign(HOME.sandbox, { tier: preview || r.tier, look: r.look }); };

  function minutes() {
    const homeD = sim.homeDistrict();
    if (inSocket()) return unlinkMinutes(socketFrom(), 0, homeD);
    const id = world.district?.id;
    if (id === 'stacks' && homeD === 'stacks') { const h = world.spawnPoints.home; return unlinkMinutes(id, h ? Math.hypot(h.x - player.pos.x, h.z - player.pos.z) : 0, homeD); }
    const r = world.spawnPoints.relay || world.spawnPoints.player;
    return unlinkMinutes(id, r ? Math.hypot(r.x - player.pos.x, r.z - player.pos.z) : 0, homeD);
  }
  const canUnlink = () => G.state === 'free' && !atHome() && !G.runner.active && !G.fighting && !G.districts.busy && !G.frames.busy
    && !ui.dialogue.open && !ui.panel.current && !overlay.cardOpen;

  function dock() { const pc = sim.playerCombatant(); pc.hp = pc.stats.hp; pc.shield = pc.stats.shield; }
  function wakeToast(sub) { ui.toast(`Home · ${tierDef().label}`, 'info', { sub, ms: 3400 }); setTimeout(botsSummary, 1500); }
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

  function request() {
    if (!canUnlink()) return;
    if (sb.unlinkAsk) { ui.hud.unlinkCard(minutes()); return; }
    go();
  }
  async function go(o = {}) {
    if (o.never) sb.unlinkAsk = false;
    if (!canUnlink()) return;
    if (sim.state.factions.heat >= 3) { ui.toast('Not with Wardens on you', 'bad', { sub: 'Lose some Heat first' }); audio.sfx('ui_deny'); return; }
    const from = inSocket() ? socketFrom() : world.district.id, min = minutes();
    preview = null; syncHome();
    if (!await G.districts.travel('home', { via: 'door', spawn: 'pad', quiet: true })) return;
    const r = sim.unlink(from, min);
    dock();
    wakeToast(`${r.clock.label} · ${min} min home · ${nightsText(sb.nightsPrepaid)}`);
    sim.save();
    G.log.push(`unlink ${from} ${min}m`);
  }
  async function enterDoor() {
    if (tierDef().district !== 'stacks') { ui.toast('Lullaby Rest', 'info', { sub: `You moved out · home is your ${tierDef().name}` }); return; }
    preview = null; syncHome();
    if (!await G.districts.travel('home', { via: 'door', quiet: true })) return;
    sim.unlink('stacks', 0);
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
    const r = sim.sleep();
    if (!r.ok) { ui.toast('Not with a contract open', 'warn'); return; }
    dock();
    audio.sfx('power_down', { vol: 0.4 });
    await overlay.card([tierDef().label.toUpperCase(), `${r.clock.label}`, nightsText(sb.nightsPrepaid)], 2200);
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
  const panelData = (tab) => ({ ...sim.roomState(), bots: sim.botsState(), preview, tab, agency: !atHome() || !!viewing, viewing });
  function terminal(tab) { ui.panel.open('room', panelData(viewing ? 'letting' : tab)); }
  function brokerage() { ui.panel.open('bots', sim.botsState()); }
  function refreshPanel() {
    if (ui.panel.current === 'room') ui.panel.update(panelData());
    else if (ui.panel.current === 'bots') ui.panel.update(sim.botsState());
  }
  const deny = (r) => {
    ui.toast(r.reason === 'credits' ? `Need ${r.need} cr` : r.reason === 'level' ? `Opens at level ${r.level}` : r.reason === 'slots' ? 'Your dock is full' : r.reason === 'max' ? 'Already maxed' : 'Can\'t do that', 'warn');
    audio.sfx('ui_deny');
  };
  const botAct = (fn, ok) => (p) => { const r = fn(p); if (!r.ok) { deny(r); return; } ok?.(r, p); audio.sfx('credits', { vol: 0.5 }); sim.save(); refreshPanel(); };
  subs.push(ui.on('bots:buy', botAct(({ id }) => sim.buyBot(id), (r) => ui.toast(`${r.model.name} · ${r.bot.name}`, 'good', { sub: 'Out on its first job already', ms: 2600 }))));
  subs.push(ui.on('bots:up', botAct(({ uid, key }) => sim.upgradeBot(uid, key), (r, p) => ui.toast(`${r.bot.name}: ${p.key === 'spd' ? 'Speed' : 'Reliability'} ${r.lv}`, 'good', { ms: 1800 }))));
  subs.push(ui.on('bots:fix', botAct(({ uid }) => sim.repairBot(uid), (r) => ui.toast(`${r.bot.name} repaired`, 'good', { sub: 'Back to work after the workshop', ms: 2000 }))));
  subs.push(ui.on('bots:sell', botAct(({ uid }) => sim.sellBot(uid), (r) => ui.toast(`Sold · +${r.credits} cr`, 'info', { ms: 1800 }))));
  subs.push(ui.on('bots:dock', botAct(() => sim.upgradeDock(), (r) => { rebuild(); ui.toast(r.dock.name, 'good', { sub: `Room for ${r.dock.slots} bots`, ms: 2200 }); })));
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
  subs.push(ui.on('room:back', () => { if (viewing) { ui.panel.close(); endViewing(); return; } preview = null; rebuild({ spawn: 'player' }); refreshPanel(); }));
  subs.push(ui.on('room:move', ({ id }) => {
    const r = sim.moveRoom(id);
    if (!r.ok) {
      ui.toast(r.reason === 'level' ? `Opens at level ${r.level}` : r.reason === 'credits' ? `Need ${r.need} cr more` : r.reason === 'contract' ? 'Finish your contract first' : 'Can\'t move there', 'warn');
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
    sim.save();
  }));

  sim.on('rent', (p) => {
    if (p.prepaid) return;
    if (p.debt) { ui.toast(`Rent owed: ${p.debt} cr`, 'warn', { sub: 'Added to the next night\'s bill', ms: 3600 }); audio.sfx('ui_deny'); }
    else ui.toast(`Rent −${p.paid} cr`, 'info', { sub: `A night at your ${tierDef().name.toLowerCase()}` });
  });
  const relabel = () => { const d = world.interactables?.find((i) => i.id === 'home'); if (d) d.label = tierDef().district === 'stacks' ? `${tierDef().label} · home` : 'Lullaby Rest'; };
  function frame(id) {
    if (id === 'home') {
      const L = HOME.layout;
      Object.assign(rig, { bounds: L.cam, anchor: L.anchor, lookLift: 0.5, view: { l: { yaw: 0, pitchBias: -14, distScale: L.dist }, p: { yaw: -0.6, pitchBias: 4, distScale: L.distP } } });
    } else if (id === 'socket') {
      const L = SOCKET_LAYOUT;
      Object.assign(rig, { bounds: L.cam, anchor: L.anchor, lookLift: 0.6, view: { l: { yaw: 0, pitchBias: -12, distScale: L.dist }, p: { yaw: -0.22, pitchBias: 6, distScale: L.distP } } });
    } else Object.assign(rig, { bounds: null, anchor: null, lookLift: 0, view: null });
  }
  const off = world.onDistrict?.((w, id) => {
    if (id !== 'home') { sim.leaveHome(); viewing = null; if (preview) { preview = null; syncHome(); } }
    if (id !== 'socket') sim.socketLeave();
    else { const b = world.interactables?.find((i) => i.id === 'booth'); if (b) { const c = sim.socketState().charge; b.label = c.left > 0 ? `Charge · ${c.cost} cr` : 'Booths cooling down'; } }
    if (id === 'stacks') relabel();
    frame(id);
  });
  relabel(); frame(world.district?.id);

  function update(dt) {
    if ((t -= dt) > 0) return;
    t = 0.25;
    const m = canUnlink() ? minutes() : null;
    if (m !== shown) { shown = m; ui.hud.unlink(m); }
  }

  return { request, go, enterDoor, leave, sleep, terminal, brokerage, agency, get viewing() { return viewing; }, enterSocket, leaveSocket, bar, charge, regular, update, minutes, get preview() { return preview; }, dispose: () => { off?.(); frame(null); for (const u of subs) u?.(); } };
}
