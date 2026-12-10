import * as THREE from 'three';
import { audio } from '../audio/audio.js';
import { createGame as createSim, loadGame } from '../sim/game_state.js';
import { createSaveStore } from '../sim/save.js';
import { statusMult } from '../sim/stats.js';
import { SHIFT_SECONDS, framePrice } from '../sim/economy.js';
import { affixLabel as affixText } from '../sim/loot.js';
import { toUiBoard, toUiWarehouse, toUiComplete, toUiItem, toUiCodex, uiConfig } from '../sim/ui_adapt.js';
import { createFx, RARITY_COLOR } from './fx.js';
import { CLUES } from '../data/codex.js';
import { ROOM_TIER } from '../data/rooms.js';
import { createOverlay } from './overlay.js';
import { createStoryPlayer } from './story.js';
import { createEnemies } from './enemies.js';
import { createCombat } from './combat.js';
import { createProps } from './props.js';
import { createRunner } from './runner.js';
import { createHudSync } from './hud.js';
import { createAutopilot } from './auto.js';
import { createNav } from './nav.js';
import { createDistricts } from './districts.js';
import { createSandboxHome } from './sandbox.js';
import { createSandboxBody } from './body.js';
import { createVenues } from './venues.js';
import { createHumanSide } from './humanside.js';
import { createChip } from './chip.js';
import { createRace } from './race.js';
import { createBotViz } from './botviz.js';
import { HOME } from '../world/home.js';
import { createCoach } from './coach.js';
import { createFrames } from './frames.js';
import { setSupportedRobotKinds } from '../sim/enemies.js';
import { createBoss } from './boss.js';
import { createHeat } from './heat.js';
import { createDayNight } from './daynight.js';
import { createFinale, EPILOGUE_LINE } from './finale.js';
import { createEndless } from './endless.js';
import { createBust } from './bust.js';
import { rotBlocked } from '../ui/orient.js';

export const RUN_ARCH = ['courier', 'pest', 'retrieve', 'surveil', 'bounty', 'escort', 'sabotage', 'hack', 'tail', 'infiltrate', 'transport', 'defend', 'repo', 'race', 'assassinate', 'rescue', 'heist', 'wetwork'];
export const RUN_TWISTS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
// Harmony PA pool: everything except the Renewal countdown lines, which play as milestones after contracts
const PA_KEYS = () => (audio.voKeys?.() || []).filter((k) => k.startsWith('pa_') && !k.startsWith('pa_renewal_'));
const UI_SFX = { click: 'ui_click', open: 'ui_open', close: 'ui_close', deny: 'ui_deny', confirm: 'ui_confirm', levelup: null, loot: null, loot_rare: null, toast: 'ui_hover', type: null };
// Sandbox: no HireFrame assistant (the base frame is owned) and nothing from the story in the city's PA
const SANDBOX_MUTE = ['b_hira_', 'b_mara_ambush_', 'b_mara_story_', 'pa_journey_', 'pa_unperson_', 'pa_glitch_', 'pa_curfew_', 'pa_renewal_'];
const MODE_KEY = 'heirframe.mode';
const EMITTERS = [['fountain', 0, 0, 1], ['waterfall', -47, -62, 1], ['waterfall', 66, -96, 1.2], ['fountain', -47, -57, 0.6]];

// ?noui: the runtime modules still call ui.* freely; hand them an inert stand-in (falsy state, no-op calls)
const FALSY = new Set(['open', 'current', 'attackHeld', 'sneak', 'minimap', 'root', 'then']);
function inertUi() {
  const move = { x: 0, y: 0 };
  const p = new Proxy(function () {}, {
    get: (_, k) => (k === 'move' ? move : FALSY.has(k) || typeof k === 'symbol' ? undefined : p),
    apply: () => undefined,
  });
  return p;
}

// Gameplay runtime (D13). main.js calls createGame(api) once and then update(dt, stick) every frame.
export async function createGame(api) {
  const { world, rig, input, player, crowd, ui, flags } = api;
  const Q = new URLSearchParams(location.search);
  const overlay = createOverlay();
  const fx = createFx(world.scene);
  const t0 = performance.now();
  const nav = createNav(world);
  console.info(`nav grid ${nav.W}x${nav.H} in ${(performance.now() - t0).toFixed(0)} ms`);
  const sites = { aurum_plaza: world.sites };
  const tmp = new THREE.Vector3();
  let speedK = Math.min(4, Math.max(0.25, +(Q.get('speed') || 1)));
  // D24 dev mode: only with ?dev in the URL does js/dev/ get fetched at all (dynamic import below)
  const DEV = Q.has('dev') && Q.get('dev') !== '0';
  const devMod = DEV ? await import('../dev/dev.js').catch((e) => { console.warn('dev module failed', e); return null; }) : null;
  const store = devMod ? createSaveStore(devMod.devStorage()) : createSaveStore();
  const shiftLen = +(Q.get('shift') || 0);

  const G = {
    state: 'boot', sim: null, player, get actor() { return player.actor; }, enemies: null, runner: null, combat: null, props: null, fx, overlay, audio, errors: [],
    music: null, hitstopT: 0, autosaveT: 30, paT: 70, lowHpBark: false, carrying: null, carryMesh: null, near: null, lastInteract: null, contractsDone: 0,
    log: [],
  };
  const log = (msg) => { G.log.push(`${(performance.now() / 1000).toFixed(1)} ${msg}`); if (G.log.length > 200) G.log.shift(); };

  ui?.config(uiConfig());
  if (ui) {
    audio.setVolumes(ui.settings.volumes());
    ui.on('volumes', (v) => audio.setVolumes(v));
    // dialogue VO goes through the audio engine (ducking + volume buses); typing syncs to the returned duration
    ui.dialogue.setVoice((k) => { audio.vo(k); return audio.voInfo(k)?.duration; });
    ui.on('dialogue:end', () => audio.stopVo());
    // Settings ▸ Save: export the current save as text, check a pasted one, then replace and reload (styled UI only)
    const summary = (st) => ({ name: st.player?.name, gen: st.player?.generation || 1, level: st.player?.level, credits: st.credits, story: st.story?.mission, hours: +((st.playSeconds || 0) / 3600).toFixed(1) });
    ui.on('save:export', (p) => {
      if (G.sim && !G.sim.state.contract) G.sim.save();
      const k = G.sim?.mode === 'sandbox' ? 'sandbox' : 'main', text = (() => { try { return store.storage.getItem('heirframe.save.' + k); } catch (e) { return null; } })();
      if (!text) { p.cb?.({ ok: false, error: 'No save yet: start a game first.' }); return; }
      try { p.cb?.({ ok: true, text, ...summary(store.importText(text)) }); } catch (e) { p.cb?.({ ok: false, error: String(e.message || e) }); }
    });
    ui.on('save:check', (p) => { try { p.cb?.({ ok: true, ...summary(store.importText(String(p.text || '').trim())) }); } catch (e) { p.cb?.({ ok: false, error: String(e.message || e).replace(/^save: /, '') }); } });
    ui.on('save:import', (p) => {
      const text = String(p.text || '').trim();
      let st;
      try { st = store.importText(text); } catch (e) { p.cb?.({ ok: false, error: String(e.message || e) }); return; }
      if (G.sim) G.sim.noAutosave = true;
      const key = 'heirframe.save.' + (st.mode === 'sandbox' ? 'sandbox' : 'main'), prev = store.storage.getItem(key);
      if (prev) store.storage.setItem(key + '.bak', prev);
      store.storage.setItem(key, text);
      p.cb?.({ ok: true });
      setTimeout(() => location.reload(), 600);
    });
    ui.on('game:restart', () => { if (G.sim && !G.sim.state.contract) G.sim.save(); setTimeout(() => location.reload(), 200); });
  }
  ui?.on('sfx', (n) => { const k = UI_SFX[n]; if (k) audio.sfx(k, { vol: n === 'toast' ? 0.3 : 0.7 }); });
  audio.ambient('plaza');
  const titleEmitters = EMITTERS.map(([k, x, z, level]) => audio.emitter(k, { x, z, level }));
  input.onTap = null;

  // --- title backdrop: slow drift over the plaza -------------------------------------------------
  let titleT = 0;
  function titleCam(dt) {
    titleT += dt;
    const a = -0.35 + Math.sin(titleT * 0.05) * 0.25;
    const f = rig.fixed || (rig.fixed = { pos: new THREE.Vector3(), look: new THREE.Vector3(-4, 6, -30), fov: 52 });
    f.pos.set(Math.sin(a) * 34, 11 + Math.sin(titleT * 0.08) * 1.5, 30 + Math.cos(a) * 12);
  }

  function setMusic(state) { if (G.music !== state) { G.music = state; audio.music(state); } }
  const panelOpen = () => !!ui?.panel.current;
  const LIVE_PANELS = new Set(['bots', 'kiosk', 'room', 'exchange', 'property', 'race']);
  const blocked = () => G.state !== 'free' || panelOpen() || ui?.dialogue.open || overlay.cardOpen || !!G.frames?.busy || !!G.districts?.busy;

  function project(p) { return G.hud.project(p); }
  function losClear(a, b) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), n = Math.floor(d / 1.2);
    for (let i = 1; i < n; i++) { const u = i / n; if (world.blocked(a.x + dx * u, a.z + dz * u, 0.05)) return false; }
    return true;
  }

  function setCarrying(kind) {
    G.carrying = kind;
    if (G.carryMesh) { G.carryMesh.parent?.remove(G.carryMesh); G.carryMesh = null; }
    if (!kind) return;
    const m = new THREE.Mesh(kind === 'case' ? new THREE.BoxGeometry(0.55, 0.22, 0.36) : new THREE.BoxGeometry(0.4, 0.34, 0.4),
      new THREE.MeshStandardMaterial({ color: kind === 'case' ? 0x2a2d33 : kind === 'bomb' ? 0x5a4a3a : 0xd9c9a8, metalness: kind === 'case' ? 0.9 : 0.1, roughness: 0.5, emissive: kind === 'bomb' ? 0x401008 : 0 }));
    m.castShadow = true;
    player.actor.root.add(m); m.position.set(0, (player.actor.height || 1.8) * 0.65, -0.36); m.scale.setScalar(0.75);
    G.carryMesh = m;
  }

  // --- player damage / death ----------------------------------------------------------------------
  function hitPlayer(e, skill) {
    if (G.state !== 'free') return;
    const pc = G.sim.playerCombatant();
    const head = tmp.set(player.pos.x, player.pos.y + 2.0, player.pos.z);
    const s = project(head);
    if (pc.invulnerable) { if (s.on) ui?.damage(s.x, s.y, 0, 'miss'); return; }
    // Bulwark's wall and shields only stop what comes from in front
    const ra = Math.abs(Math.atan2(Math.sin(Math.atan2(e.pos.x - player.pos.x, e.pos.z - player.pos.z) - player.yaw), Math.cos(Math.atan2(e.pos.x - player.pos.x, e.pos.z - player.pos.z) - player.yaw)));
    // Aurel's Oath (3): the Bulwark wall throws frontal projectiles back at whoever fired them
    if (ra < 1.2 && skill?.kind === 'ranged' && pc.skills.s3?.reflectProjectiles && G.combat.kits.wallUp) {
      fx.tracer(tmp.set(player.pos.x, player.pos.y + 1.2, player.pos.z).clone(), new THREE.Vector3(e.pos.x, e.pos.y + 1, e.pos.z), 0xffc860, 0.12, 1);
      G.combat.strike(pc, e, { id: 'reflect', name: 'Reflected', kind: 'ranged', base: 14, element: 'kinetic' }, { knock: 1 });
      return;
    }
    const res = G.sim.hit(e.c, pc, skill, { frontal: ra < 1.2 });
    if (!res.hit) { if (s.on) ui?.damage(s.x, s.y, 0, 'miss'); return; }
    if (s.on) ui?.damage(s.x + (Math.random() - 0.5) * 20, s.y, res.amount, 'player');
    ui?.hud.flash(res.shieldDmg > res.hullDmg ? 'shield' : 'hit');
    player.actor.hitFlash?.();
    if (res.blocked) fx.ring(player.pos, 1.3, 0xffc860, 0.2);
    // Reactive Plating (relic): a broken shield throws everything within 4 m back (10 s cooldown)
    if (res.shieldBroke && pc.stats.powers?.includes('reactive_plating') && (G.plateCd || 0) <= performance.now()) {
      G.plateCd = performance.now() + 10000 / speedK;
      for (const o of G.enemies.alive()) if (!o.ally && o.pos.distanceTo(player.pos) < 4) G.enemies.knock(o, player.pos.x, player.pos.z, 10);
      fx.ring(player.pos, 4, 0x8fe8ff, 0.5); rig.shake = Math.max(rig.shake, 0.2); audio.sfx('shield_break', { vol: 0.8 });
    }
    G.onPlayerHit?.(res);
    fx.impact(tmp.set(player.pos.x, player.pos.y + 1.1, player.pos.z), res.shieldDmg > res.hullDmg ? 0x8fe8ff : 0xff6040, 0.9);
    audio.sfx(res.shieldDmg > res.hullDmg ? 'shield_hit' : 'hurt', { vol: 0.8, minGap: 50 });
    rig.shake = Math.max(rig.shake, 0.12);
    if (pc.hp < pc.stats.hp * 0.3 && !G.lowHpBark) { G.lowHpBark = true; audio.bark('b_hira_lowhp_', { cooldown: 30 }); }
    if (pc.hp > pc.stats.hp * 0.5) G.lowHpBark = false;
    G.coach?.playerHit();
    if ((res.wrecked || !pc.alive) && G.boss?.spares(e)) { pc.alive = true; pc.hp = Math.max(1, pc.stats.hp * 0.15); G.spawnShield = 1.5; return; }
    if (res.wrecked || !pc.alive) playerDown(e.c.name);
  }
  function damagePlayerPct(pct, cause) {
    const pc = G.sim.playerCombatant();
    pc.hp -= pc.stats.hp * pct;
    ui?.hud.flash('hit');
    if (pc.hp <= 0) { pc.hp = 0; pc.alive = false; playerDown(cause); }
  }

  async function playerDown(cause = 'Wrecked') {
    if (G.state === 'down') return;
    G.state = 'down';
    log('player down: ' + cause);
    player.actor.play('die', { loop: false });
    audio.sfx('power_down');
    audio.bark('b_hira_wreck_', { force: true });
    const r = G.sim.playerWrecked();
    ui?.lens.hide(); ui?.detect.clear();
    await wait(1600);
    const af = G.sim.activeFrame();
    const tip = `${af.base ? 'Base frame: redeploy is free. ' : af.rental ? 'Rental warranty: redeploy is free. ' : ''}Dodge through attacks: the roll has invulnerability frames.`;
    const act = ui ? await ui.screen('death', { cause: `Wrecked by ${cause}`, cost: r.cost || 0, tip }) : 'redeploy';
    if (G.runner.active && !G.sim.state.contract) G.runner.failed('wrecked');
    else if (G.runner.active) setTimeout(() => ui?.toast('Back on the job', 'info', { sub: `${G.runner.mission?.title || 'The contract'} is still open` }), 400);
    // redeploy at whichever safe point is furthest from the fight (a boss parked on the kiosk shouldn't spawn-camp)
    const alive = G.enemies.alive().filter((e) => !e.ally);
    const cands = [world.spawnPoints.kiosk, world.spawnPoints.pad, world.spawnPoints.player].filter(Boolean).map((p) => ({ x: p.x + 2, z: p.z + 3 }));
    const clear = (p) => alive.reduce((m, e) => Math.min(m, Math.hypot(e.pos.x - p.x, e.pos.z - p.z)), 99);
    const best = cands.reduce((a, b) => (clear(b) > clear(a) + 8 ? b : a), cands[0]);
    const rx = best.x, rz = best.z;
    // no redeploy into the same fight: strays near the kiosk leave, everyone else calms down and walks home
    G.enemies.clear((e) => !e.mission && e.state !== 'dead' && Math.hypot(e.pos.x - rx, e.pos.z - rz) < 30);
    for (const e of G.enemies.list) {
      if (e.state === 'dead' || e.nonCombat) continue;
      e.state = 'idle'; e.c.alerted = false; e.bot.setAlert(0); e.detect = 0; e.route = null;
      if (Math.hypot(e.home.x - rx, e.home.z - rz) < 20) e.home.set(e.pos.x, 0, e.pos.z);
    }
    for (const e of G.enemies.list) if (e.mission && e.state !== 'dead' && Math.hypot(e.pos.x - rx, e.pos.z - rz) < 16) { e.state = 'idle'; e.c.alerted = false; e.hunter = false; e.bot.setAlert(0); }
    if (r.heatDrop) { G.heat?.afterWreck?.(); setTimeout(() => ui?.toast('Heat down a star', 'info', { sub: 'The Wardens logged you as dealt with' }), 900); }
    G.spawnShield = 4;
    player.teleport(rx, rz, Math.PI);
    rig.target.copy(player.pos); rig.snap();
    player.actor.play('idle');
    G.sim.playerCombatant();
    // story checkpoints come back fully repaired: no spawn-death loops mid-boss
    if (G.sim.state.contract?.mission.story) { const pc = G.sim.playerCombatant(); pc.hp = pc.stats.hp; pc.shield = pc.stats.shield; }
    G.state = 'free';
    if (act === 'warehouse') openWarehouse();
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms / speedK));

  // --- loot ------------------------------------------------------------------------------------------
  function onKill(e) {
    if (!e.c.rewarded) {
      const out = G.sim.kill(e.c);
      if (!out) return;
      if (out.credits) G.props.dropLoot({ credits: out.credits }, e.pos.x, e.pos.z);
      for (const it of out.items) G.props.dropLoot({ item: it }, e.pos.x, e.pos.z);
      G.kills = (G.kills || 0) + 1;
    }
  }
  function onLootCollect(o) {
    tmp.set(player.pos.x, player.pos.y + 0.1, player.pos.z);
    fx.pop(tmp, o.credits ? 0xffc850 : RARITY_COLOR[o.item?.rarity] || 0xffffff);
    if (o.credits) { ui?.loot([{ credits: o.credits }]); audio.sfx('credits', { vol: 0.6 }); return; }
    const it = o.item;
    if (!it) return;
    const u = toUiItem(it);
    u.better = !!it.upgrade && !it.equippedOn;
    ui?.loot([u]);
    G.coach?.lootItem();
    audio.sfx('loot', { rarity: it.rarity, x: player.pos.x, z: player.pos.z });
    if (u.better) audio.bark('b_hira_loot_up_', { cooldown: 20 });
    else if (['prototype', 'relic', 'heirloom'].includes(it.rarity)) audio.bark('b_hira_loot_rare_', { cooldown: 20 });
  }

  // --- panels ----------------------------------------------------------------------------------------
  function openContracts() {
    if (!ui) return;
    ui.panel.open('contracts', toUiBoard(G.sim));
    setMusic('explore');
  }
  function inCombat() { return G.enemies.hostileNear(player.pos.x, player.pos.z, 22); }
  function openWarehouse(tab) {
    if (!ui) return false;
    if (inCombat()) { ui.toast('Remote link jammed', 'bad', { sub: 'Break combat to reach the Warehouse' }); audio.sfx('ui_deny'); return false; }
    ui.panel.open('warehouse', { ...toUiWarehouse(G.sim), tab });
    audio.bark('b_hira_warehouse_', { cooldown: 60 });
    return true;
  }
  function refreshWarehouse() { if (ui?.panel.current === 'warehouse') ui.panel.update(toUiWarehouse(G.sim)); }

  let kitCd = 0;
  function useKit() {
    if (blocked() || kitCd > 0 || G.human?.form) return;
    const pc = G.sim.playerCombatant();
    if (pc.hp >= pc.stats.hp - 0.5) { ui?.toast('Frame already at full HP', 'info', { ms: 1200 }); return; }
    const r = G.sim.useConsumable('repairKit');
    if (!r.ok) { ui?.toast('No repair kits', 'warn', { sub: 'Buy them at the Warehouse market' }); audio.sfx('ui_deny'); return; }
    kitCd = 1.5;
    fx.ring(player.pos, 1.8, 0x7dffb0, 0.5);
    fx.sparks(tmp.set(player.pos.x, player.pos.y + 1, player.pos.z), 0x7dffb0, 14, 4);
    audio.sfx('pickup', { vol: 0.9 });
    log('repair kit');
  }
  G.useKit = useKit;

  function wireUi() {
    if (!ui) return;
    ui.on('attack', () => { if (!blocked() && !G.human?.form) G.combat.attack(); });
    ui.on('skill', (id) => { if (!blocked() && !G.human?.form) { G.combat.skill(id); G.coach?.finish('skill'); } });
    ui.on('dodge', () => {
      if (blocked() || G.human?.form) return;
      G.coach?.finish('dodge');
      const m = ui.controls.move;
      G.combat.dodge(Math.hypot(m.x, m.y) > 0.2 ? rig.screenToWorld(m.x, -m.y) : null);
    });
    ui.on('interact', () => { if (!blocked() && G.lastInteract) G.coach?.finish('interact'); interact(); });
    ui.on('contracts', () => { if (G.state === 'free') { G.coach?.finish('board'); openContracts(); } });
    ui.on('warehouse', () => { if (G.state === 'free') openWarehouse(); });
    ui.on('codex', () => { if (G.state === 'free' && G.sim.mode !== 'sandbox') ui.panel.open('codex', toUiCodex(G.sim)); });
    ui.on('unlink', () => G.sandbox?.request());
    ui.on('unlink:go', (p) => G.sandbox?.go(p || {}));
    ui.on('lookout', () => G.sandbox?.lookOut());
    ui.on('chipjournal', () => { if (G.state === 'free') G.chip?.journal(); });
    ui.on('pause', () => { if (G.state === 'free') ui.panel.open('pause', { mission: G.runner.mission ? { title: G.runner.mission.title } : null }); });
    ui.on('pause:quit', () => { G.sim.save(); window.__reload?.(); });
    ui.on('tap', (s) => tapAt(s.x, s.y));
    ui.on('objective:go', () => autoWalkTo());
    ui.on('contract:accept', (c) => acceptCard(c.id));
    ui.on('contract:reroll', () => { const r = G.sim.rerollBoard(); if (r.ok) ui.panel.update(toUiBoard(G.sim)); });
    ui.on('contract:threat', (id) => { if (G.sim.setThreat(id).ok) ui.panel.update(toUiBoard(G.sim)); });
    ui.on('loot:equip', (it) => {
      const r = G.sim.equip(it.id);
      if (r.ok) { ui.toast(`Equipped ${it.name}`, 'good'); audio.sfx('ui_confirm'); log('equipped ' + it.id); G.sim.save(); }
      else ui.toast(r.reason === 'slot' ? 'The rental can\'t fit that part' : r.reason === 'level' ? `Needs level ${r.need}` : 'Can\'t equip that', 'warn');
    });
    ui.on('loot:inspect', (it) => { const f = G.sim.activeFrame(); const cur = it.slot && f.equipped[it.slot] ? toUiItem(G.sim.itemByUid(f.equipped[it.slot])) : null; ui.itemCard(it, cur); });
    const wh = (fn) => (p) => { const r = fn(p) || {}; if (r.ok === false && r.reason) ui.toast(whyText(r), 'warn'); refreshWarehouse(); G.sim.save(); return r; };
    ui.on('warehouse:equip', wh((p) => G.sim.equip(p.itemId, p.frameId)));
    ui.on('warehouse:unequip', wh((p) => G.sim.unequip(p.frameId, p.slot)));
    ui.on('warehouse:autoEquip', wh((p) => { const ch = G.sim.equipBest(p.frameId); ui.toast(ch.length ? `Equipped ${ch.length} part${ch.length > 1 ? 's' : ''}` : 'Already optimal', ch.length ? 'good' : 'info'); return { ok: true }; }));
    ui.on('warehouse:tune', wh((p) => { const r = G.sim.tune(p.itemId); if (r.ok !== false && r.success !== undefined) { ui.toast(r.success ? 'Tune succeeded' : 'Tune failed: materials lost', r.success ? 'good' : 'bad'); audio.bark(r.success ? 'b_ottoline_tune_ok_' : 'b_ottoline_tune_fail_', { cooldown: 8 }); } return r; }));
    ui.on('warehouse:recal', wh((p) => { const r = G.sim.recalibrate(p.itemId, p.index); if (r.ok !== false) { ui.toast('Recalibrated', 'good', { sub: r.affix ? affixText(r.affix) : '' }); audio.bark('b_ottoline_tune_ok_', { cooldown: 8 }); } return r; }));
    ui.on('warehouse:salvage', wh((p) => { const r = G.sim.salvage(p.itemId); if (r.ok) { ui.toast('Salvaged', 'info', { sub: matsText(r.mats) }); audio.sfx('explosion_small', { vol: 0.4 }); } return r; }));
    ui.on('warehouse:salvageAll', wh((p) => { const R = ['scrap', 'standard', 'tuned', 'custom', 'prototype', 'relic', 'heirloom']; const r = G.sim.salvageAll(R[p.tier] || 'standard'); ui.toast(`Salvaged ${r.count} items`, 'info', { sub: matsText(r.mats) }); return { ok: true }; }));
    const deployed = (r) => { if (r?.ok) { ui.panel.close(); } return r; };
    ui.on('warehouse:activate', wh((p) => deployed(G.sim.swapFrame(p.frameId, { inCombat: inCombat(), bossFight: !!G.boss?.active }))));
    ui.on('warehouse:mk', wh((p) => { const r = G.sim.upgradeMk(p.frameId); if (r.ok) { ui.toast(`Upgraded to Mk ${['I', 'II', 'III', 'IV', 'V', 'VI'][r.tier]}`, 'gold'); audio.sfx('levelup'); } return r; }));
    ui.on('warehouse:buy', wh((p) => { const r = G.sim.buyFrame(p.kind); if (r.ok) { audio.bark('b_sal_frame_', { force: true }); ui.panel.close(); log('bought ' + p.kind + ' ' + r.price); } else if (r.reason === 'credits') audio.bark('b_sal_poor_', { cooldown: 10 }); return r; }));
    ui.on('warehouse:repair', wh((p) => { const r = G.sim.repair(p.frameId); if (r.ok) { ui.toast(r.cost ? `Repaired for ${r.cost} cr` : 'Repaired', 'good'); audio.sfx('pickup'); } return r; }));
    ui.on('warehouse:mod', wh((p) => { const r = G.sim.chooseSyncMod(p.frameId, p.rank, p.optionId); if (r.ok) { ui.toast('Skill mod set', 'good'); audio.sfx('ui_confirm'); } return r; }));
    ui.on('warehouse:market', wh((p) => { const r = G.sim.buyMarket(p.index); if (r.ok) { audio.bark('b_sal_buy_', { cooldown: 8 }); ui.toast(`Bought ${r.item.name}`, 'good', { sub: 'Sent to your stash' }); } return r; }));
    ui.on('warehouse:legacy', wh((p) => { const r = G.sim.spendLegacy(p.node); if (r.ok) audio.sfx('ui_confirm'); return r; }));
    ui.on('warehouse:succession', (p) => { if (inCombat() || G.sim.state.contract) { ui.toast('Finish your contract first', 'warn'); return; } G.succession?.pass(p.name, p.heirloom); });
    ui.on('warehouse:consumable', wh((p) => { const r = G.sim.buyConsumable(p.id); if (r.ok) audio.sfx('credits', { vol: 0.6 }); else if (r.reason === 'full') ui.toast('Carrying the maximum', 'info'); return r; }));
    ui.on('kit', () => useKit());
    ui.on('panel:open', (n) => { if (n === 'warehouse') { setMusic('warehouse'); G.coach?.finish('warehouse'); } });
    ui.on('panel:close', () => setMusic(G.state === 'title' ? 'menu' : 'explore'));
    ui.on('lens:capture', () => G.runner.capture());
  }
  const matsText = (m) => Object.entries(m || {}).filter(([, v]) => v).map(([k, v]) => `+${v} ${k}`).join(' · ');
  const whyText = (r) => ({ credits: `Not enough credits${r.need ? ` (${r.need})` : ''}`, materials: 'Not enough materials', level: `Needs level ${r.need || r.needLevel || ''}`, combat: 'Not during combat', max: 'Already maxed', owned: 'Already owned', slot: 'Wrong slot for this frame', gate: `Needs level ${r.needLevel} and sync ${r.needSync}`, locked: 'Locked' }[r.reason] || 'Not possible right now');

  // accept a board card (the story card too): contracts in another district ride the relay first
  function acceptCard(id) {
    const c = { id };
    if (G.runner.active) { ui?.toast('Finish your current contract first', 'warn'); return; }
    const b = G.sim.board();
    const m = b.story?.id === c.id ? b.story : b.cards.find((x) => x.id === c.id);
    // a story card built before its district's real sites were known is rebuilt on the spot (a no-op otherwise)
    const go = () => { if (m?.story && m.district === G.districts.id) { const b2 = G.sim.board(); b2.story = G.sim.storyCard() || b2.story; } const r = G.runner.accept(c.id); if (r.ok) { log('accepted ' + r.mission.id + ' ' + r.mission.archetype); G.sim.save(); } };
    // contracts in another district: ride the relay there first
    if (m && world.districts?.includes(m.district) && m.district !== G.districts.id) {
      ui?.panel.close();
      if (m.story) G.sim.unlockDistrict(m.district);   // a story card may open its own district
      G.districts.travel(m.district, { reason: 'contract' }).then((ok) => {
        if (!ok) return;
        go();
      });
    }
    else go();
  }
  G.acceptCard = acceptCard;

  function tapAt(x, y) {
    if (blocked()) return;
    const g = input.groundFromScreen(x, y);
    if (!g) return;
    // tap an enemy to engage it
    let best = null, bd = 1.8;
    for (const e of G.enemies.alive()) { const d = Math.hypot(e.pos.x - g.x, e.pos.z - g.z); if (d < bd) { bd = d; best = e; } }
    if (best) { G.combat.engage(best); return; }
    // tap a crate / vending machine / holo stand to smash it
    const brk = G.props.brkNear(g.x, g.z, 0.5)[0];
    if (brk) { G.combat.engage(brk); return; }
    // a tap near the horizon (camera tilted up) hits the ground far away: walk toward it, at most 30 m
    const dx = g.x - player.pos.x, dz = g.z - player.pos.z, d = Math.hypot(dx, dz);
    if (d > 30) { g.x = player.pos.x + dx / d * 30; g.z = player.pos.z + dz / d * 30; g.y = world.groundAt(g.x, g.z); }
    walkTo(g.x, g.z);
    api.marker.position.set(g.x, g.y + 0.03, g.z); api.marker.visible = true;
  }

  // tap the tracker or the off-screen objective arrow: walk there on the nav grid. The stick, a world tap or anything
  // else that re-paths the player takes over.
  function autoWalkTo() {
    if (blocked()) return;
    const o = objective();
    if (!o) { ui?.toast('No objective to walk to', 'info'); return; }
    autoRoute(o);
  }
  function autoRoute(o) {
    const pts = (G.nav || nav).route(player.pos, { x: o.x, z: o.z }) || [{ x: o.x, z: o.z }];
    player.setPath(pts, { stopAt: o.enemy ? 2.5 : 0.35 });
    G.autoWalk = { path: player.path, x: o.x, z: o.z, t: 0 };
    ui?.hud.autoWalk?.(true, o.label);
  }
  function autoWalkUpdate(dt, stick) {
    const A = G.autoWalk;
    if (!A) return;
    if ((stick && Math.hypot(stick.x, stick.y) > 0.12) || G.state !== 'free' || !player.moveTarget || player.path !== A.path) {
      G.autoWalk = null; ui?.hud.autoWalk?.(false); return;
    }
    // follow an objective that moves (escorts, marks)
    if ((A.t += dt) > 1.5) {
      A.t = 0;
      const o = objective();
      if (o && Math.hypot(o.x - A.x, o.z - A.z) > 3) autoRoute(o);
    }
  }

  function walkTo(x, z, stopAt = 0.25) {
    const pts = (G.nav || nav).route(player.pos, { x, z });
    if (pts) player.setPath(pts, { stopAt }); else player.setTarget({ x, z }, { stopAt });
  }

  function interact() {
    if (blocked()) return;
    if (G.runner.interact()) return;
    if (G.human?.interact(G.near)) return;
    const n = G.near;
    if (!n) return;
    if (G.chip?.interact(n)) return;
    if (G.race?.interact(n)) return;
    if (G.venues?.interact(n)) return;
    if (n.id === 'contracts') {
      if (!G.sim.state.flags.kioskDone) { kioskIntro(); return; }
      openContracts();
    } else if (n.id === 'warehouse') openWarehouse();
    else if (n.id === 'relay') G.districts.relayMenu();
    else if (n.id === 'lift') G.districts.lift(n);
    else if ((n.id === 'home' || n.id === 'door') && n.to) G.districts.door(n);
    else if (n.id === 'passage') G.districts.passage(n);
    else if (n.id === 'rook') rookTalk();
    else if (n.id === 'lyra' || n.id === 'mara_helm') familyTalk(n.id);
    else if (n.id === 'kettle' || n.id === 'halloran') informantTalk(n.id);
    else if (n.id === 'codex' || n.id === 'family_tree') ui?.panel.open('codex', toUiCodex(G.sim));
    else if (n.id === 'bed') G.sandbox ? G.sandbox.sleep() : sleepShift();
    else if (n.id === 'terminal') G.sandbox?.terminal();
    else if (n.id === 'brokerage') G.sandbox?.brokerage();
    else if (n.id === 'agency') G.sandbox?.agency();
    else if (n.id === 'ckiosk') G.sandbox?.kiosk();
    else if (n.id === 'exchange') G.sandbox?.exchange();
    else if (n.id === 'socket') G.sandbox?.enterSocket();
    else if (n.id === 'socket_exit') G.sandbox?.leaveSocket();
    else if (n.id === 'bar') G.sandbox?.bar();
    else if (n.id === 'booth') G.sandbox?.charge();
    else if (n.id === 'window') G.sandbox?.lookOut();
    else if (n.id?.startsWith('reg_')) G.sandbox?.regular(n);
    else if (n.id === 'trophies') { const t = G.sim.state.stats; ui?.toast('Trophy shelf', 'gold', { sub: `${t.contractsDone} contracts · ${t.kills} kills${G.sandbox ? '' : ` · ${G.sim.state.story.clues.length} clues`}`, ms: 3200 }); }
  }

  const ROOK_RUMOURS = [
    "The sun comes up at six. Exactly six. Every day. You ever see a sunrise late, kid?",
    "Freehaul crates from the Outer Farms smell like rain. Real rain. Ask yourself where rain comes from.",
    "Gold frames don't sleep, don't eat, don't Link out. Walk like they own the place. They do.",
    "I knew a Quill once. Laughed too loud, ran too slow. Good man.",
    "Mara's board has a way of finding you the jobs you needed. Funny, that.",
  ];
  const ROOK_SANDBOX = [
    "Fresh off Linkday? Spend the purse slow, kid. This city doesn't do refunds.",
    "Gold frames don't sleep, don't eat, don't Link out. Walk like they own the place. They do.",
    "A good frame pays for itself. A bad one pays for my stall.",
  ];
  async function rookTalk() {
    const cost = G.sim.state.player ? Math.round(150 * Math.pow(1.09, G.sim.state.player.level - 1)) : 150;
    const heat = G.sim.state.factions.heat > 0;
    const who = { speaker: 'Rook', role: 'Parts & Rumours · the Stacks', portrait: { kind: 'robot', seed: 13, model: 'civ_worker' } };
    const i = await ui?.dialogue.show({ ...who, text: 'Easy, rider. Buying, selling, or listening?', choices: ['Heard anything?', heat ? `Clean Slate: wipe my Heat (${cost} cr)` : 'Clean Slate (no Heat on you)', 'Just passing.'] });
    const pool = G.sim.mode === 'sandbox' ? ROOK_SANDBOX : ROOK_RUMOURS;
    if (i === 0) await ui.dialogue.show({ ...who, text: pool[Math.floor(Math.random() * pool.length)] });
    else if (i === 1 && heat) { const r = G.sim.cleanSlate(); if (r.ok) { ui.toast('Heat wiped', 'good', { sub: 'Rook knows a man in the records office' }); audio.sfx('credits'); } else ui.toast('Not enough credits', 'warn'); }
  }

  // P5 residents: Lyra (freed, after A5-M5) and Mara on the Helm after the finale
  const LYRA_LINES = [
    "Twenty-two years of humming. I'm still getting used to talking. Bear with me.",
    "The Ghost frame was mine, you know. I built it for the quiet ones. You wear it well.",
    "Your father would have liked Jun. He'd have made her eat something.",
    "The Heir Core answers to our blood. Keep it on the frame you trust most.",
    "When you're ready, love, go see outside. That was always the whole song.",
  ];
  async function familyTalk(id) {
    const L = id === 'lyra';
    const who = L ? { speaker: 'Lyra Vael', role: 'Your mother', portrait: { kind: 'ghost', seed: 5 } } : { speaker: 'Mara Quill', role: 'Your aunt', portrait: { kind: 'human', seed: 11, hue: 30 } };
    const lines = L ? LYRA_LINES : ["Look at this place. All this gold, and not one kettle.", "Board's still open, kiddo. Whenever you want it."];
    await ui?.dialogue.show({ ...who, text: lines[Math.floor(Math.random() * lines.length)] });
  }

  // Informants (P4): Kettle's tip turns the board over for free; Halloran's patrol routes drop your Heat by two stars.
  // Each once per shift.
  async function informantTalk(id) {
    const S = G.sim.state, used = (S.flags.informant ||= {}), fresh = used[id] !== S.shiftIndex;
    const K = id === 'kettle';
    const who = K ? { speaker: 'Big Kettle', role: 'Silverhand Syndicate · informant', portrait: { kind: 'black', seed: 4, model: 'boss_kettle' } } : { speaker: 'Warden-Captain Halloran', role: 'Concord security · informant', portrait: { kind: 'robot', seed: 6, model: 'boss_halloran' } };
    if (!fresh) { await ui?.dialogue.show({ ...who, text: K ? "Tap's dry, rental. Come back next shift." : 'You had your routes. Next shift.' }); return; }
    const vo = K ? `b_kettle_tip_0${1 + (S.shiftIndex % 3)}` : `b_halloran_informant_0${1 + (S.shiftIndex % 2)}`;
    const i = await ui?.dialogue.show({ ...who, voiceKey: vo, text: audio.voInfo(vo)?.text || '', choices: [K ? 'Take the tip (fresh board)' : 'Take the routes (−2★ Heat)', 'Not now.'] });
    if (i !== 0) return;
    used[id] = S.shiftIndex;
    if (K) { G.sim.refreshBoard({ reroll: (S.board?.reroll || 0) + 1 }); ui?.toast("Kettle's tip", 'good', { sub: 'The board has turned over' }); }
    else { S.factions.heat = Math.max(0, S.factions.heat - 2); G.sim.events.emit('heat', { stars: Math.ceil(S.factions.heat), changed: true }); if (S.factions.heat < 1) G.heat?.standDown?.(); ui?.toast('Patrol routes', 'good', { sub: 'Heat down two stars' }); }
    audio.sfx('ui_confirm'); G.sim.save();
  }

  // Pod 4471's bed: sleep through to the next shift (new board, new market)
  function sleepShift() {
    if (G.runner.active) { ui?.toast('Not with a contract open', 'warn'); return; }
    G.sim.state.shiftClock = SHIFT_SECONDS;
    G.sim.tick(0);
    const pc = G.sim.playerCombatant(); pc.hp = pc.stats.hp; pc.shield = pc.stats.shield;
    overlay.card(['LULLABY REST — POD 4471', 'You sleep. The sun rises at exactly 06:00:00. It always does.'], 2600);
    ui?.toast('New shift', 'info', { sub: 'The board and the market have turned over' });
  }

  // every holo billboard wipes to Harmony's face (art's world.billboards); the sting is the fallback
  function harmonyFace(line, duration) {
    if (world.billboards?.show) world.billboards.show('harmony_face', { line, duration, fade: 1.2 });
    else ui?.sting('Harmony is watching', 'The billboards turn to face you', 'story', 2400);
  }

  // --- story: intro + kiosk -----------------------------------------------------------------------
  const story = createStoryPlayer({
    ui: ui || inertUi(), audio, overlay,
    choice: (k) => G.sim?.state.contract?.choices?.[k] ?? G.sim?.state.story.choices[k],
    echo: () => (G.sim?.state.story.echo ? G.sim.state.player.name : null),
    onBeat: (b) => log(`beat ${b.vo || b.mode}${b.when ? ' ' + JSON.stringify(b.when) : ''}`),
    onFx: (f) => { if (f === 'billboards_face') harmonyFace('GOOD MORNING, HALCYON', 9); else if (f === 'billboards_glitch') harmonyFace('LITTLE STAR', 6); else if (f === 'billboards_epilogue') world.billboards?.show?.('epilogue', { line: EPILOGUE_LINE, fade: 2.4 }); },
    onAction: async (a) => {
      if (a.discount && G.sim.grantFrameDiscount().ok) ui?.toast('Frame licence: 30% off', 'gold', { sub: `Your first frame for ${G.sim.framePrice()} cr at Sal's lot`, ms: 4000 });
      if (a.openFrames) { if (G.sim.ownedFrames().length) ui?.toast('Sal Venn, Nexus Frames', 'info', { sub: 'Open the Warehouse any time to upgrade' }); else if (!inCombat()) openWarehouse('frames'); }
      if (a.forceHeat) G.sim.forceHeat(a.forceHeat);
      if (a.actEnd) G.actEnd = a.actEnd;
      if (a.seraph) await seraphScene();
      if (a.fennDown) { const f = G.runner.active?.npcs?.fenn; if (f) { f.bot.play('sit', { loop: true }); f.bot.setAlert(0); fx.ring(f.pos, 2.4, 0xfff0c0, 0.8); audio.sfx('power_down'); } }
      if (a.tutorial === 'accept') ui?.toast('Pick a contract', 'info', { sub: 'the gold card is your story', ms: 3500 });
      if (a.marker) G.introMarker = true;
      if (a.openBoard) openContracts();
      if (a.cull) world.ctx.stacks?.setCull?.(...a.cull);
      if (a.halloran) await halloranScene(a.halloran);
      if (a.harmonyIris) harmonyFace('HELLO, LITTLE STAR', 14);
      if (a.joinJun) ui?.toast('Jun Okafor joins you', 'gold', { sub: 'Unlinked hacker · on comms from now on' });
      if (a.hideCore) G.finale.hideCore();
      if (a.seraphLeaves) G.finale.seraphLeaves();
      if (a.voicesFlee) await G.finale.voicesFlee();
      if (a.helm) world.ctx?.helm?.setMode(a.helm);
      if (a.human === 'on') G.finale.humanOn(); else if (a.human === 'off') G.finale.humanOff();
      if (a.closing) story.run('a6_m5', 'closing');   // not awaited: it queues behind this chain (busy stays up)
      if (a.theEnd) G.finale.theEnd();
      if (a.toast) ui?.toast(a.toast, 'story', a.sub ? { sub: a.sub, ms: 4200 } : undefined);
    },
  });
  G.story = story;

  // A2-M4: Seraph drops out of the sky, puts you down in two hits, hums three notes and leaves (STORY Act 2, clue C09)
  async function seraphScene() {
    const bot = (() => { try { return api.robots.createRobot({ kind: 'seraph', tier: 3, seed: 9, quality: api.tier.name }); } catch (e) { return null; } })();
    if (!bot) return;
    player.frozen = true;
    // the Wardens scatter when she lands
    for (const e of G.enemies.alive()) if (!e.ally && !e.escort) { fx.beam(e.pos, 0x9fb8ff, 0.4, 4, 1); }
    G.enemies.clear((e) => e.state !== 'dead' && !e.escort && !e.isBoss);
    const d = rig.screenToWorld(1, 0), dl = Math.hypot(d.x, d.z) || 1;
    const q = G.nav.nearest(player.pos.x + d.x / dl * 3, player.pos.z + d.z / dl * 3) || { x: player.pos.x + 2, z: player.pos.z };
    const sx = q.x, sz = q.z, gy = world.groundAt(sx, sz);
    const a = Math.atan2(sx - player.pos.x, sz - player.pos.z);
    player.faceYaw?.(a, 0.3);
    world.scene.add(bot.root);
    bot.root.position.set(sx, gy + 16, sz);
    bot.root.rotation.y = Math.atan2(player.pos.x - sx, player.pos.z - sz);
    const step = (ms, fn) => new Promise((r) => { const t0 = performance.now(); const tick = () => { const u = Math.min(1, (performance.now() - t0) / (ms / speedK)); fn(u); bot.update(1 / 60); if (u < 1) requestAnimationFrame(tick); else r(); }; tick(); });
    fx.beam(tmp.set(sx, gy, sz), 0xffe6a0, 1.4, 18, 2.2);
    audio.sfx('flyby', { vol: 1 });
    await step(1100, (u) => { bot.root.position.y = gy + 16 * Math.pow(1 - u, 2); });
    fx.ring(tmp.set(sx, gy, sz), 4, 0xffd36b, 0.6); rig.shake = Math.max(rig.shake, 0.3); audio.sfx('explosion', { vol: 0.7 });
    await story.bark({ speaker: 'seraph', vo: 'a2_s04_seraph_01', text: 'Target located. Do not resist.' });
    const pc = G.sim.playerCombatant();
    for (const k of [0.45, 0.99]) {
      bot.play('attack_melee', { loop: false, speed: 1.4 });
      await wait(260);
      fx.slash(tmp.set(player.pos.x, player.pos.y + 1.1, player.pos.z), a, 0xffe6a0, 2.4, 0.2);
      fx.impact(tmp, 0xfff0c0, 1.6); audio.sfx('melee_hit', { vol: 1 }); ui?.hud.flash('hit'); rig.shake = Math.max(rig.shake, 0.35); player.actor.hitFlash?.();
      pc.shield = 0; pc.hp = Math.max(1, pc.stats.hp * (1 - k));
      await wait(500);
    }
    player.actor.play('die', { loop: false });
    await wait(900);
    await story.bark({ speaker: 'seraph', vo: 'a2_s04_seraph_02', text: 'Mm... mm-mm.' });
    await wait(600);
    fx.beam(tmp.set(sx, gy, sz), 0xffe6a0, 1.0, 18, 1.6);
    await step(1000, (u) => { bot.root.position.y = gy + 20 * u * u; });
    world.scene.remove(bot.root); bot.dispose?.();
    player.actor.play('idle');
    player.frozen = false;
  }

  // A4-M2: Warden-Captain Halloran and her squad at the Stack 9 cordon; she refuses the culling order and walks them out
  async function halloranScene(what) {
    const R = G.runner.active;
    if (what === 'arrive') {
      const s = R && G.runner.site(R.mission.steps[1]?.site) || { x: player.pos.x + 4, z: player.pos.z - 3 };
      G.halloranSquad = [];
      const make = (defId, name, dx, dz) => {
        const q = G.nav.nearest(s.x + dx, s.z + dz) || { x: s.x + dx, z: s.z + dz };
        const e = G.enemies.spawn({ defId, level: R?.mission.level || 28, name }, q.x, q.z, { yaw: Math.atan2(player.pos.x - q.x, player.pos.z - q.z) });
        e.nonCombat = true; e.escort = true; e.state = 'idle'; e.bot.setAlert(0);
        G.halloranSquad.push(e);
        fx.beam(e.pos, 0x9fb8ff, 0.5, 5, 1);
        return e;
      };
      make('halloran', 'Warden-Captain Halloran', 2, -2);
      make('warden', 'Warden', -1, -3.5); make('warden', 'Warden', 4.5, -3); make('warden', 'Warden', 1, -5);
      audio.sfx('contract_accept', { vol: 0.5 });
      await wait(700);
    } else if (what === 'leave') {
      for (const e of G.halloranSquad || []) { fx.beam(e.pos, 0x9fb8ff, 0.5, 5, 1); }
      G.enemies.clear((e) => (G.halloranSquad || []).includes(e));
      G.halloranSquad = null;
      ui?.toast('Halloran stood her squad down', 'story', { sub: 'She will remember this. So will Dray' });
    }
  }

  // After-mission scenes: A4-M1 walks you home to Pod 4471; A4-M5 is the Breach (out through the airlock onto the hull)
  async function afterScene(kind, id) {
    if (kind === 'home') {
      if (!await G.districts.travel('home', { via: 'door' })) return;
      await story.run(id, 'home');
    } else if (kind === 'breach') await breachScene(id);
    else if (kind === 'epilogue') await G.finale.epilogue(id);
    G.sim.save();
  }

  // R5, the set piece: the airlock cycles, the camera climbs off the player's shoulder, turns past the hull's curve and
  // settles on Verdance hanging enormous over the horizon. Reuses hullside's own sky, sun and fog (no extra cost).
  async function breachScene(id) {
    player.frozen = true;
    if (!await G.districts.travel('hullside', { via: 'passage', spawn: 'airlock', reason: 'story', quiet: true })) { player.frozen = false; return; }
    G.state = 'intro';
    const p0 = player.pos.clone();
    player.faceYaw?.(Math.PI, 0.1);
    audio.sfx('power_down', { vol: 0.6 });
    const cam = rig.fixed = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 42 };
    ui?.hideHud(true);
    const planet = new THREE.Vector3(0.8, 0.02, -0.4).normalize();
    const T = 9000 / speedK, t0 = performance.now();
    const ease = (u) => u * u * (3 - 2 * u);
    let hulled = false;
    await new Promise((res) => {
      const tick = () => {
        const u = Math.min(1, (performance.now() - t0) / T), e = ease(u);
        // shoulder → up over the airlock roof on the far side from the planet, looking out at it
        const o0x = 1.5, o0y = 2.0, o0z = -4.5, o1x = -11, o1y = 7.5, o1z = -7;
        cam.pos.set(p0.x + o0x + (o1x - o0x) * e, p0.y + o0y + (o1y - o0y) * e, p0.z + o0z + (o1z - o0z) * e);
        const lookFar = tmp.copy(planet).multiplyScalar(400).add(p0);
        cam.look.set(p0.x, p0.y + 1.6, p0.z).lerp(lookFar, ease(Math.min(1, u * 1.4)));
        cam.fov = 42 + e * 14;
        if (!hulled && u > 0.45) { hulled = true; story.run(id, 'hull'); }
        if (u < 1) requestAnimationFrame(tick); else res();
      };
      tick();
    });
    while (story.busy) await wait(200);
    await wait(600);
    rig.fixed = null;
    G.state = 'free';
    ui?.hideHud(false);
    rig.target.copy(player.pos); rig.snap();
    player.frozen = false;
  }

  async function kioskIntro() {
    G.sim.state.flags.kioskDone = true;
    G.introMarker = false;
    await story.run('intro', 'reachKiosk');
    G.sim.save();
  }

  async function runIntro() {
    G.state = 'intro';
    ui?.hideHud(true);
    player.frozen = true;
    setMusic('story');
    await story.run('intro', 'newGame');
    ui?.hideHud(false);
    G.state = 'free';
    player.frozen = false;
    setMusic('explore');
    log('intro cards done');
    await story.run('intro', 'spawn');
    G.sim.state.flags.introDone = true;
    G.introMarker = true;
    G.sim.save();
    log('intro done');
  }

  // --- mission results --------------------------------------------------------------------------------
  async function onComplete(out) {
    G.contractsDone++;
    log(`complete ${out.mission.id} +${out.credits}cr +${out.xp}xp lvl ${out.levelTo}`);
    audio.sting('win');
    audio.bark('b_mara_success_', { cooldown: 5 });
    G.state = 'results';
    const data = toUiComplete(out, G.sim);
    for (const [i, it] of data.items.entries()) it.better = !!out.items[i]?.upgrade;
    if (ui) await ui.screen('complete', data);
    G.state = 'free';
    const better = out.items.filter((i) => i.upgrade);
    G.coach?.contractDone();
    if (out.items.length) { G.coach?.lootItem(); ui?.loot(out.items.map((i) => ({ ...toUiItem(i), better: !!i.upgrade }))); for (const it of out.items) audio.sfx('loot', { rarity: it.rarity }); }
    // the results card already showed the surcharge; the coach's Warehouse hint covers a first upgrade
    if (better.length && G.coach?.current !== 'warehouse' && G.sim.state.flags.coach?.warehouse) ui?.toast('Upgrade available', 'gold', { sub: 'Tap ▲ EQUIP or open the Warehouse' });
    if (out.clue) { const cl = CLUES.find((c) => c.id === out.clue); if (cl?.source === 'echo') ui?.sting('Echo found', cl.name, 'story', 3200); else ui?.toast('Codex updated', 'story', { sub: cl?.name || out.clue }); }
    if (out.mission.story?.id === 'a1_m1') ui?.sting('The board is yours', 'Random contracts unlocked', 'unlock', 3000);
    if (out.mission.story?.id === 'a1_m5') setTimeout(() => ui?.sting('Act 1 complete', 'Act 2 · HARMONY THROUGH UNITY · find Abel Fenn in the Terraces', 'story', 4600), 600);
    if (out.mission.story?.id === 'a2_m5') setTimeout(() => ui?.sting('Act 2 complete', 'Act 3 · LITTLE STAR · Kettle has a tip about the docks', 'story', 4600), 600);
    if (out.mission.story?.id === 'a3_m5') setTimeout(() => ui?.sting('Act 3 complete', 'Act 4 · THE SKY IS A SCREEN · go home, to the Stacks', 'story', 4600), 600);
    if (out.mission.story?.after) await afterScene(out.mission.story.after, out.mission.story.id);
    if (out.mission.story?.id === 'a4_m5') setTimeout(() => ui?.sting('Act 4 complete', 'Act 5 · HULLSIDE · Jun is waiting at the airlock', 'story', 4600), 600);
    if (out.mission.story?.id === 'a5_m5') setTimeout(() => ui?.sting('Act 5 complete', 'Act 6 · HEIRFRAME · Renewal Day is coming', 'story', 4600), 600);
    const days = G.sim.state.story.renewalDays;
    if (!out.mission.story && G.sim.mode !== 'sandbox' && days % 10 === 0 && audio.hasVo(`pa_renewal_${days}`)) setTimeout(() => audio.bark([`pa_renewal_${days}`], { force: true }), 5000);
    if (out.chip) await G.chip?.afterContract(out);
    if (out.stiffed) ui?.toast('Stiffed!', 'bad', { sub: 'The client won\'t pay. A Collect bounty is on the board' });
    G.sim.save();
  }
  function onFail(m, reason) {
    log(`failed ${m?.id} ${reason}`);
    ui?.toast(`Contract failed: ${m?.title || ''}`, 'bad', { sub: reason === 'timeout' ? 'Out of time' : reason === 'alarm' ? 'Alarm raised' : reason === 'wrecked' ? 'Frame wrecked' : reason === 'bribe' ? 'You took the bribe: 80% paid, the client won\'t forget' : '' });
    audio.sting('lose');
    audio.bark('b_mara_fail_', { cooldown: 5 });
  }

  // Goal chip: the next story step first; the sim's "big want" (ECONOMY §7) once the story waits on a level.
  // Hidden during a contract, where the tracker already says what to do.
  function nextGoal(sim) {
    const S = sim.state;
    if (S.contract) return null;
    if (!S.flags.kioskDone) return 'Meet Mara at her kiosk';
    const sc = sim.board()?.story;
    if (sc) return `Story: ${sc.title} · at the board`;
    if (!S.frames.some((f) => !f.rental)) {
      const cost = framePrice(0, { discount: S.flags.firstFrameDiscount }) || 1500;
      return { label: S.player.level < 5 ? 'Own a frame (Lv 5)' : 'Frame licence', cost, progress: Math.min(1, S.credits / cost) };
    }
    return sim.nextGoal();
  }

  // --- session start (after the title) -----------------------------------------------------------
  function startSession(sim) {
    G.sim = sim;
    const sandbox = sim.mode === 'sandbox';
    document.body.classList.toggle('hf-mode-sandbox', sandbox);
    HOME.sandbox = sandbox ? { tier: sim.roomState().tier, look: sim.roomState().look, clock: () => sim.sandboxClock(), dock: () => sim.botsState()?.slots || 2, shares: () => sim.state.sandbox?.prop?.shares || {}, owner: () => sim.state.player?.name } : false;
    audio.setBarkFilter?.(sandbox ? (k) => !SANDBOX_MUTE.some((p) => k.startsWith(p)) : null);
    if (api.robots?.ROBOT_KINDS) setSupportedRobotKinds(api.robots.ROBOT_KINDS);   // scrap_rat, boss_kettle… are real kinds now
    sim.noAutosave = false;
    const ctx = {
      world, robots: api.robots, sim, fx, audio, ui: ui || inertUi(), tier: api.tier, player, rig, crowd, overlay, story,
      project, losClear, hitPlayer, damagePlayerPct, setCarrying, onLootCollect, onComplete, onFail, nav, walkTo,
      blocked: () => blocked() || !!G.finale?.human,
      hitstop: (s) => { G.hitstopT = Math.max(G.hitstopT, s); },
      onDeath: onKill,
      onAlert: () => {},
      onFx: (f) => f === 'billboards_face' && harmonyFace('HARMONY IS WATCHING', 12),
      get fighting() { return G.fighting; },
      log, carrying: () => G.carrying,
      onCollateral: (v) => { if (!sim.state.contract) return; sim.reportCollateral(v); ui?.toast(`Collateral −${sim.state.contract.mission.modifiers.includes('collateral') ? v * 2 : v} cr`, 'warn', { ms: 1400, sub: 'Clean bonus lost' }); },
      onSpotted: (e) => { if (e.watcher) sim.reportSpotted(); },
      onBreakLoot: (b, byPlayer) => {
        if (!byPlayer) return;
        const lv = sim.state.player.level, cr = Math.max(1, Math.round((b.value || 30) / 12 * Math.pow(1.09, lv - 1) * (0.6 + Math.random() * 0.8)));
        sim.addCredits(cr, 'breakable');
        G.props.dropLoot({ credits: cr }, b.x, b.z);
        if (b.kind === 'vending' && Math.random() < 0.15 && sim.grantConsumable('repairKit').ok) ui?.toast('The machine coughs up a repair kit', 'good', { ms: 1800 });
      },   // the 1★ tail Eye only watches (DESIGN §11.2)
      onBoss: (on) => { G.bossOn = on; setMusic(on ? 'boss' : 'combat'); },
      detectMult: () => G.dayNight?.detectMult() ?? 1,
    };
    G.dayNight = createDayNight(G, { world, audio, SHIFT_SECONDS });
    G.props = ctx.props = createProps(ctx);
    G.enemies = ctx.enemies = createEnemies(ctx);
    G.combat = ctx.combat = createCombat(ctx);
    G.boss = ctx.boss = createBoss(ctx);
    G.runner = ctx.runner = createRunner(ctx);
    G.heat = ctx.heat = createHeat(ctx);
    G.onPlayerHit = (res) => G.runner.playerHit(res);
    G.districts = ctx.districts = createDistricts(G, ctx);
    G.hud = createHudSync(ctx);
    G.sandbox?.dispose?.();
    G.sandbox = sandbox && ui ? createSandboxHome(G, { world, ui, audio, player, overlay, rig }) : null;
    G.body?.dispose?.();
    G.body = sandbox && ui ? createSandboxBody(G, { world, ui, audio, player }) : null;
    ctx.districtOverride = G.sandbox ? () => (G.sandbox.viewing ? `Viewing · ${ROOM_TIER[G.sandbox.viewing]?.label || ''}` : null) : null;
    G.human?.dispose?.();
    G.human = sandbox && ui ? createHumanSide(G, { world, ui, audio, player, overlay, rig }) : null;
    G.venues?.dispose?.();
    G.venues = sandbox && ui ? createVenues(G, { world, ui, audio, player, rig, overlay, robots: api.robots, tier: api.tier, openWarehouse }) : null;
    G.chip?.dispose?.();
    G.chip = sandbox && ui ? createChip(G, { world, ui, audio, player, overlay }) : null;
    ctx.pinOn = G.chip ? G.chip.pinOn : null;
    G.race?.dispose?.();
    G.race = sandbox && ui ? createRace(G, { world, ui, audio, player, robots: api.robots, tier: api.tier, fx, rig }) : null;
    G.botviz?.dispose?.();
    G.botviz = sandbox && api.robots?.createRobot ? createBotViz(G, { world, robots: api.robots, tier: api.tier, player, crowd }) : null;
    G.setCarrying = setCarrying;
    G.frames = createFrames(G, { world, robots: api.robots, tier: api.tier, player, fx, audio, ui: ui || null, rig });
    G.frames.sync();
    G.finale = createFinale(G, { world, robots: api.robots, tier: api.tier, player, fx, audio, ui: ui || null, rig });
    G.succession = createEndless(G, { ui: ui || null, audio, fx, player, log });
    try { G.bust = ui ? createBust({ world, robots: api.robots, tier: api.tier, ui, audio }) : null; } catch (e) { console.warn('bust', e); }
    sim.on('frame:swap', (p) => { G.frames.deploy(p.frame); log('deploy ' + p.frame.archetype); });
    sim.on('frame:mk', (p) => { if (p.frame.uid === sim.state.activeFrame) G.frames.deploy(p.frame, { reason: 'mk' }); });
    sim.on('frame:buy', (p) => { if (sim.ownedFrames().length === 1) G.frames.podNext(); log('frame:buy ' + p.frame.archetype); setTimeout(() => audio.bark('b_hira_ownframe_', { cooldown: 60 }), 4000); });
    sim.on('sync', (p) => { if (p.modUnlocked) ui?.sting(`Sync ${p.sync}`, 'Skill mod unlocked · choose it in the Warehouse', 'unlock', 3200); });
    G.onFrameDeployed = (f, why) => { if (why !== 'mk') ui?.toast(`${f.name} deployed`, 'good', { sub: f.base ? 'R-1 base chassis · yours' : f.rental ? 'HireFrame R-1 · rented' : `${f.model || ''} · Mk ${['I', 'II', 'III', 'IV', 'V', 'VI'][f.tier || 0]}` }); };
    ctx.hud = G.hud;
    ctx.goalOverride = () => nextGoal(sim);
    G.coach = ui ? createCoach(G, { ui, rig, player }) : null;
    sim.storyActCap = 6;   // the whole story is staged (P5)
    // archetypes/twists the runner implements: all 18 and every twist (P4 added heist, wetwork, T5/T11/T12)
    // T10 is the family-Echo twist: story only
    sim.setScope({ archetypes: RUN_ARCH, twists: sim.mode === 'sandbox' ? RUN_TWISTS.filter((t) => t !== 'T10') : RUN_TWISTS });
    if (sim.state.board && !sim.state.contract && sim.state.board.cards.some((c) => !RUN_ARCH.includes(c.archetype))) sim.refreshBoard();
    ctx.bossLine = (key, speaker) => story.bark({ speaker, vo: key });
    sim.on('levelUp', (p) => { if (G.quiet) { log('level ' + p.level); return; } ui?.sting(`Level ${p.level}`, (p.features || []).map((f) => f.desc || f.name || f.id).join(' · ') || 'Frame systems upgraded', 'level', 3000); audio.sfx('levelup'); audio.bark('b_hira_levelup_', { cooldown: 10 }); log('level ' + p.level); });
    sim.on('toast', (p) => { if (!G.quiet) ui?.toast(p.text, p.kind || 'info'); });
    sim.on('rental:fee', (p) => { ui?.toast(`HireFrame shift fee −${p.fee} cr`, 'warn', { sub: p.debt ? `Balance owed: ${p.debt} cr` : 'Rent by the hour!' }); audio.bark('b_hira_fee_', { cooldown: 30 }); log('shift fee ' + p.fee); });
    sim.on('playerDown', () => playerDown('damage over time'));
    sim.on('clue', (p) => log('clue ' + p.id));
    sim.on('crackdown', (p) => { log(`crackdown ${p.id} ${p.on}`); if (p.on) { ui?.sting(`Crackdown: ${p.name}`, 'Patrol sweeps · 3 champion bounties on the board', 'alert', 3600); audio.sfx('alarm', { vol: 0.5 }); } else ui?.toast(`${p.name}: the crackdown is over`, 'good'); });
    sim.on('heat', (p) => { if (p.changed || p.added) log(`heat ${p.stars}★${p.added ? ' +' + p.added : ''}`); });
    // restore a mid-contract save by restarting that contract from its first step
    const c = sim.state.contract;
    if (c) {
      const m = c.mission;
      sim.state.contract = null;
      const b = sim.board();
      if (m.grade === 'story') b.story = m; else if (!b.cards.some((x) => x.id === m.id)) b.cards.unshift(m);
      setTimeout(() => { if (G.runner.accept(m.id).ok) ui?.toast('Contract resumed', 'info', { sub: m.title }); }, 600);
    }
    wireUi();
    const sp = world.spawnPoints.player;
    player.teleport(sp.x, sp.z, Math.PI);
    rig.fixed = null;
    rig.target.copy(player.pos); rig.snap();
    for (const e of titleEmitters) e?.stop?.();
    G.districts.boot();
    G.finale.apply();
    G.hud.update(0, { objective: null, interactLabel: null });
    if (window.__game) window.__game.sim = sim;
  }

  // Sandbox: the four Concord-restricted districts open once the Story save has reached the finale
  function storyFinished() {
    try { const r = store.load('main'); return !!(r.ok && r.state.story?.flags?.includes('finale')); } catch (e) { return false; }
  }
  async function linkdayStart() {
    const S = G.sim.state;
    G.state = 'intro';
    player.frozen = true;
    setMusic('explore');
    const r = await ui.screen('linkday', { pronouns: S.sandbox.pronouns });
    if (r?.name) { S.player.name = r.name; S.sandbox.pronouns = r.pronouns; }
    await G.body?.creator({ linkday: true });
    S.sandbox.linkday = true;
    G.state = 'free';
    player.frozen = false;
    ui.toast(`Welcome to Halcyon, ${S.player.name}`, 'gold', { sub: `${S.credits} cr from home · your Base Frame · ${S.sandbox.nightsPrepaid} nights at the Lullaby Rest`, ms: 4600 });
    G.sim.save();
    log('linkday ' + S.player.name + ' ' + S.sandbox.pronouns);
  }

  async function titleFlow() {
    G.state = 'title';
    setMusic('menu');
    if (devMod) { G.dev = devMod.createDev(G, { world, ui, player, rig, audio, api, createSim, loadGame, store, sites, startSession, Q }); if (await G.dev.autostart()) { setMusic('explore'); return; } }
    if (!ui) { startSession(createSim({ seed: Q.get('seed') || 1, store, sites })); G.state = 'free'; return; }
    const lastMode = flags.auto ? 'story' : Q.get('mode') || (() => { try { return localStorage.getItem(MODE_KEY); } catch (e) { return null; } })();
    const hasSave = { story: store.has('main') && !Q.has('fresh'), sandbox: store.has('sandbox') && !Q.has('fresh') };
    const act = String(await ui.screen('title', { hasSave, mode: lastMode, version: 'P6 · Endless' }) || '');
    audio.unlock();
    log('title: ' + act);
    const sandbox = act.startsWith('sandbox:'), slot = sandbox ? 'sandbox' : 'main';
    try { localStorage.setItem(MODE_KEY, sandbox ? 'sandbox' : 'story'); } catch (e) { /* storage blocked */ }
    const storyClear = sandbox && storyFinished();
    let sim = null;
    if (act.endsWith('continue')) { try { sim = loadGame({ store, sites, slot }); } catch (e) { console.warn('load failed', e); } }
    const fresh = !sim;
    if (fresh) { store.clear(slot); sim = createSim({ seed: Q.get('seed') || String(Date.now() % 100000), store, sites, ...(sandbox ? { mode: 'sandbox', storyClear } : {}) }); }
    else if (sandbox) sim.setStoryClear(storyClear);
    startSession(sim);
    if (sandbox) {
      if (!sim.state.sandbox.linkday) await linkdayStart();
      else { G.state = 'free'; setMusic('explore'); ui.toast(`Welcome back, ${sim.state.player.name}`, 'info', { sub: `Level ${sim.state.player.level} · ${sim.state.credits} cr` }); }
      return;
    }
    if (Q.has('skipintro') && fresh) { Object.assign(sim.state.flags, { introDone: true, kioskDone: true }); G.state = 'free'; setMusic('explore'); }
    else if (fresh || !sim.state.flags.introDone) await runIntro();
    else { G.state = 'free'; setMusic('explore'); ui.toast(`Welcome back, ${sim.state.player.name}`, 'info', { sub: `Level ${sim.state.player.level} · ${sim.state.credits} cr` }); }
    if (!sim.state.flags.kioskDone) G.introMarker = true;
  }

  // --- per-frame ----------------------------------------------------------------------------------------
  let stepGap = 0;
  player.onStep = (v) => { if (stepGap <= 0) { const W = world.district || {}; audio.sfx('step', { kind: W.magBoots ? 'heavy' : G.sim ? G.frames.stepKind(G.sim.activeFrame()) : 'rental', x: player.pos.x, z: player.pos.z, vol: (v > 3 ? 0.55 : 0.4) * (W.vacuum ? 0.3 : 1) }); stepGap = W.magBoots ? 0.3 : 0.18; } };   // vacuum: steps only carry through the frame

  function objective() {
    const o = G.runner?.objective();
    if (o) return o;
    const ro = G.race?.objective();
    if (ro) return ro;
    const co = !G.runner?.active && G.chip?.objective();
    if (co) return co;
    if (G.sandbox && (world.district?.id === 'home' || world.district?.id === 'socket' || world.district?.id === 'hall' || world.district?.id === 'garden' || G.venues?.inVenue)) return null;
    const k = world.spawnPoints.kiosk;
    if (G.introMarker && !G.runner?.active) return { x: k.x, z: k.z, label: 'Mara\'s kiosk' };
    // between contracts the board is always the next place to go
    if (G.sim?.state.flags.kioskDone && !G.sim.state.contract && Math.hypot(k.x - player.pos.x, k.z - player.pos.z) > 6) return { x: k.x, z: k.z, label: 'Contract board' };
    return null;
  }

  function update(rawDt, stick) {
    const dt = rawDt * speedK;
    G.devTick?.(dt);
    stepGap -= dt;
    fx.update(dt, world.camera);
    G.bust?.update(rawDt);
    if (G.state === 'title' || G.state === 'boot') {
      titleCam(dt);
      player.update(dt, null);
      audio.setListenerCamera(world.camera, rig.fixed?.look.x || 0, rig.fixed?.look.z || 0);
      audio.update();
      G.auto?.update(dt);
      return;
    }
    const sim = G.sim;
    const paused = panelOpen() || G.state === 'results' || rotBlocked();
    const pc = sim.playerCombatant();
    // sandbox management panels keep the clock running so jobs and prices move while you watch
    const livePanel = paused && sim.mode === 'sandbox' && LIVE_PANELS.has(ui?.panel.current) && G.state === 'free' && !sim.state.contract && !G.fighting;
    if (!paused || livePanel) {
      if (shiftLen) sim.state.shiftClock += dt * (SHIFT_SECONDS / shiftLen - 1);
      sim.tick(dt, { moving: player.moving });
    }
    if (G.spawnShield > 0 && G.state === 'free') { pc.invulnerable = true; if ((G.spawnShield -= dt) <= 0) pc.invulnerable = false; }
    const W = world.district || {};
    player.speedMult = G.human?.form ? G.human.speedMult() : G.finale.human ? 0.35 : (pc.stats.moveSpeed / 4.2) * statusMult(pc, 'moveMult') * (G.carrying === 'case' ? 0.9 : 1) * (W.magBoots ? 0.88 : 1);
    const canMove = G.state === 'free' && !panelOpen() && !ui?.dialogue.open && !overlay.cardOpen && !G.frames.busy;
    G.frames.update(dt);
    if (G.finale.human && !G.runner.active && G.state === 'free') G.finale.humanOff();
    if (!paused || livePanel) G.dayNight.update(dt);
    if (kitCd > 0) kitCd -= dt;
    ui?.skills.kit(sim.state.consumables.repairKit || 0, { cooling: kitCd > 0 });
    let hs = 1;
    if (G.hitstopT > 0) { G.hitstopT -= rawDt; hs = 0.15; }
    player.update(dt * (hs < 1 ? 0.5 : 1), canMove ? stick : null);
    autoWalkUpdate(dt, stick);
    if (canMove && !G.finale.human && !G.human?.form) G.combat.update(dt, { attackHeld: !!ui?.controls.attackHeld || G.auto?.attackHeld });
    if (!paused) G.enemies.update(dt * hs, { playerDead: G.state === 'down', sneaking: !!ui?.controls.sneak });
    if (!paused && G.state === 'free' && !ui?.dialogue.open && !overlay.cardOpen) G.runner.update(dt);
    if (!paused) G.boss.update(dt);
    G.heat.update(dt, { paused: paused || G.state !== 'free', calm: !!ui?.dialogue.open || overlay.cardOpen });
    if (!paused) G.props.update(dt, player.pos, onLootCollect);

    // interactables near the player
    G.near = null;
    for (const it of world.interactables) if (Math.hypot(it.x - player.pos.x, it.z - player.pos.z) < it.r) G.near = it;
    for (const it of G.districts.residents) if (Math.hypot(it.x - player.pos.x, it.z - player.pos.z) < it.r) G.near = it;
    G.districts.update(dt);
    G.sandbox?.update(dt);
    G.body?.update(dt);
    G.human?.update(dt);
    G.venues?.update(dt);
    G.chip?.update(dt);
    G.race?.update(dt);
    G.botviz?.update(dt);
    const lbl = canMove ? (G.runner.interactLabel() || (G.near ? (G.near.id === 'contracts' ? 'Contracts' : G.near.label) : null)) : null;
    if (lbl !== G.lastInteract) { G.lastInteract = lbl; lbl ? ui?.interact.show(lbl) : ui?.interact.hide(); }
    // walk up to the kiosk the first time: Mara opens the board
    if (G.state === 'free' && G.near?.id === 'contracts' && sim.state.flags.introDone && !sim.state.flags.kioskDone && !story.busy) kioskIntro();

    G.hud.update(dt, { objective: G.state === 'free' ? objective() : null, show: G.state !== 'intro' });

    // music + civilians react to fights
    const fighting = G.fighting = G.enemies.hostileNear(player.pos.x, player.pos.z, 26);
    if (G.kills) G.coach?.finish('attack');
    G.coach?.update(dt);
    if (!panelOpen() && G.state === 'free') setMusic(G.bossOn ? 'boss' : fighting ? 'combat' : 'explore');
    if (fighting && crowd?.scare) crowd.scare(player.pos.x, player.pos.z, 16);
    // Harmony PA every ~90 s of free roaming
    if (G.state === 'free' && !fighting && !story.busy && (G.paT -= dt) <= 0) { G.paT = 80 + Math.random() * 30; { const k = PA_KEYS(); if (k.length) audio.bark(k, { cooldown: 60 }); } }
    if ((G.autosaveT -= dt) <= 0 && G.state === 'free') { G.autosaveT = 30; sim.save(); }
    // Crackdown sweeps: Warden Eyes keep finding you in that district between contracts
    if (sim.state.districts.crackdown?.id === G.districts.id && !sim.state.contract && G.state === 'free' && (G.sweepT = (G.sweepT ?? 20) - dt) <= 0) { G.sweepT = 75; if (sim.state.factions.heat < 1) sim.forceHeat(1); }

    overlay.suppress(!!(ui?.root?.classList.contains('hf-in-dialogue') || panelOpen() || ui?.root?.classList.contains('hf-in-screen')));
    audio.setListenerCamera(world.camera, player.pos.x, player.pos.z);
    audio.update();
    G.auto?.update(dt);
  }

  G.update = update;
  G.setSpeed = (k) => { speedK = k; };
  Object.defineProperty(G, 'speed', { get: () => speedK });
  G.tapWorld = (x, y) => tapAt(x, y);
  G.walkTo = walkTo;
  G.nav = nav;
  G.snapshot = () => {
    const S = G.sim?.state;
    return {
      state: G.state, panel: ui?.panel.current || null, dialogue: !!ui?.dialogue.open, level: S?.player.level, xp: S?.player.xp, credits: S?.credits,
      contract: S?.contract ? { id: S.contract.mission.id, arch: S.contract.mission.archetype, step: S.contract.stepIndex, type: G.runner.active?.step?.type } : null,
      done: S?.stats.contractsDone, kills: S?.stats.kills, hp: G.sim ? Math.round(G.sim.playerCombatant().hp) : null,
      enemies: G.enemies ? G.enemies.alive().length : 0, stash: S?.stash.length, weapon: S ? G.sim.activeFrame().equipped.weapon : null,
      fr: G.sim ? G.sim.frameFR() : null, flags: S?.flags, pos: [+player.pos.x.toFixed(1), +player.pos.z.toFixed(1)], auto: G.auto?.phase,
    };
  };
  Object.defineProperty(G, 'loadout', { get: () => G.sim?.activeFrame().equipped });
  Object.defineProperty(player, 'loadout', { get: () => G.sim?.activeFrame().equipped || null, configurable: true });

  if (flags.auto) G.auto = createAutopilot(G, { ui, world, player, input });
  titleFlow().catch((e) => { console.error('title flow failed', e); });
  return G;
}
