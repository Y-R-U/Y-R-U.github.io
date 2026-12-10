import { createNav } from './nav.js';
import { DISTRICT_ORDER } from '../data/districts.js';

export const DISTRICT_NAMES = { aurum_plaza: 'Aurum Plaza', brightline: 'Brightline Boulevard', terraces: 'Verdant Terraces', arcology: 'Nexus Arcology', arcology_servers: 'Arcology Server Floor', portside: 'Portside', stacks: 'The Stacks', home: 'Home · Pod 4471', socket: 'The Socket', salon: 'Lacquer · frame salon', showroom: 'Nexus Frames showroom', hall: 'Lullaby Rest · corridor', garden: 'The Glasshouse', spine: 'The Spine', hullside: 'Hullside', meridian: 'Meridian Wreck', helm: 'The Helm', landfall: 'Verdance Landfall' };
const NAMES = DISTRICT_NAMES;
const AMBIENT = { aurum_plaza: 'plaza', brightline: 'boulevard', terraces: 'park', arcology: 'interior', arcology_servers: 'interior', portside: 'city', stacks: 'undercity', home: 'interior', socket: 'interior', salon: 'interior', showroom: 'interior', hall: 'interior', garden: 'interior', spine: 'warehouse', hullside: null, meridian: null, helm: 'interior', landfall: 'park' };
const EMITTERS = { aurum_plaza: [['fountain', 0, 0, 1], ['waterfall', -47, -62, 1], ['waterfall', 66, -96, 1.2], ['fountain', -47, -57, 0.6]], brightline: [['traffic', 0, -60, 0.8], ['crowd', 0, 20, 0.7]],
  terraces: [['wind', 0, 0, 0.6], ['fountain', 0, -30, 0.7]], arcology: [['holo', 0, 0, 0.6], ['machine', 0, -30, 0.5]], arcology_servers: [['machine', 0, 0, 0.9]],
  portside: [['wind', 0, 60, 0.7], ['machine', 32, 68, 0.6]], stacks: [['machine', 0, -84, 0.7], ['machine', 5, 20, 0.4], ['wind', -5, 40, 0.4]], home: [['room', 0, 0, 0.6]], socket: [['room', 0, 0, 0.5], ['crowd', 0, -1, 0.25]], salon: [['room', 0, 0, 0.5]], hall: [['room', 0, 0, 0.35]], garden: [['room', 0, 0, 0.4], ['crowd', 0, 0, 0.2]], showroom: [['room', 0, 0, 0.5], ['holo', 3, -1, 0.3]],
  spine: [['machine', -31, 22, 0.9], ['machine', -31, -18, 0.9], ['machine', -31, -56, 0.9], ['waterfall', 14, 50, 0.6], ['waterfall', -14, 20, 0.6], ['waterfall', 14, -30, 0.6], ['waterfall', -14, -66, 0.6]],
  hullside: [], meridian: [['machine', 0, 0, 0.25]], helm: [['holo', 0, -76, 0.8], ['room', 0, 0, 0.5]], landfall: [['wind', 0, 0, 0.7], ['machine', 34, 40, 0.3]] };

// District travel (P2b world API): the Transit Relay interactable, contract-driven hops, and the swap cleanup
// (player to the relay, strays and mission props cleared, nav rebuilt, sites re-registered with the sim).
export function createDistricts(G, ctx) {
  const { world, sim, ui, audio, player, rig } = ctx;
  let emitters = [];
  const D = { busy: false };
  const sandbox = () => sim.mode === 'sandbox';
  const lockText = (l) => (l?.concord ? 'Restricted by Concord' : l?.level ? `Opens at level ${l.level}` : null);

  function ambience(id) {
    for (const e of emitters) e?.stop?.();
    audio.ambient(id in AMBIENT ? AMBIENT[id] : 'city');   // null = vacuum: no bed at all
    emitters = (EMITTERS[id] || []).map(([k, x, z, level]) => audio.emitter(k, { x, z, level }));
  }

  // every district swap (relay, save resume, story jumps): nothing from the old district may survive it
  function cleanup(w, id) {
    G.enemies.clear(() => true);
    for (const d of [...G.enemies.decoys]) G.enemies.removeDecoy(d);
    G.props.collectAll(ctx.onLootCollect);
    if (!G.runner.active) G.props.clearMission();
    G.props.bindWorld();
    G.boss?.end();
    G.heat?.reset?.();
    G.combat?.reset();
    G.nav = ctx.nav = createNav(world);
    G.runner.reset?.();
    sim.setSites(id, world.sites);
    player.setTarget?.(null);
    G.near = null;
    ambience(id);
    spawnResidents(id);
  }
  const unsub = world.onDistrict ? world.onDistrict(cleanup) : null;

  // district residents gameplay owns (Round 5b): Rook at his Stacks stall — rumours and the Clean Slate
  // + the informants (P4): Big Kettle after A1-M4 (Aurum, by the boulevard), Halloran after A4-M2 (Arcology offices)
  const RESIDENTS = {
    stacks: [{ id: 'rook', site: 'st_npc_rook', kind: 'civ_worker', seed: 13, label: 'Rook · Parts & Rumours' }],
    aurum_plaza: [{ id: 'kettle', site: 'npc_boulevard', kind: 'boss_kettle', seed: 4, label: 'Big Kettle · informant', after: 'a1_m4', sit: true },
      { id: 'rue', site: 'npc_boulevard', kind: 'civ_black', seed: 63, label: 'Rue · waiting by the boulevard', when: () => !!G.chip?.shouldRue(), anim: 'phone', r: 2.2 }],
    arcology: [{ id: 'halloran', site: 'ax_npc_offices', kind: 'boss_halloran', seed: 6, label: 'Halloran · informant', after: 'a4_m2' }],
    // P5: Lyra, freed (phase 4 = warm eyes), after A5-M5: on Meridian by the dock, and in the Helm once it is open
    meridian: [{ id: 'lyra', site: 'mr_npc_dock', kind: 'seraph', tier: 3, phase: 4, seed: 5, label: 'Lyra Vael · your mother', after: 'a5_m5' }],
    helm: [{ id: 'lyra', site: 'hl_npc_lyra', kind: 'seraph', tier: 3, phase: 4, seed: 5, label: 'Lyra Vael · your mother', after: 'a6_m5' },
      { id: 'mara_helm', site: 'hl_npc_mara', kind: 'civ_worker', seed: 11, label: 'Mara Quill', after: 'a6_m5' }],
    // S5: The Socket's barkeep and regulars (sandbox only; the district doesn't exist in Story)
    socket: [
      { id: 'barkeep', site: 'sk_bartender', kind: 'civ_worker', seed: 21, label: 'Ozzy · barkeep', exact: true, face: 0, anim: 'idle', r: 0, noShadow: true },
      { id: 'reg_juno', site: 'sk_stool', kind: 'civ_gold', seed: 22, label: 'Juno · regular', exact: true, face: Math.PI, sit: true, y: 0.47, r: 1.2, noShadow: true },
      { id: 'reg_pim', site: 'sk_table_c', kind: 'civ_chrome', seed: 23, label: 'Pim · regular', exact: true, face: -Math.PI / 2, anim: 'talk', r: 1.2, noShadow: true },
      { id: 'reg_tess', site: 'sk_table_a', kind: 'civ_black', seed: 24, label: 'Tess · regular', exact: true, face: 1.3, anim: 'phone', r: 1.2, noShadow: true },
      { kind: 'civ_chrome', site: 'sk_table_b', seed: 25, exact: true, face: -1.9, anim: 'lean', r: 0, lod: 'far', noShadow: true },
      { kind: 'civ_gold', site: 'sk_booth1', seed: 26, exact: true, face: -Math.PI / 2, sit: true, y: 0.16, r: 0, lod: 'far', noShadow: true },
      { kind: 'civ_worker', site: 'sk_booth3', seed: 27, exact: true, face: -Math.PI / 2, sit: true, y: 0.16, r: 0, lod: 'far', noShadow: true },
    ],
    // S9: Lacquer's stylist + clients, the showroom's clerk, browsers and the three plinth frames
    salon: [
      { id: 'stylist_vee', site: 'sl_stylist', kind: 'civ_gold', seed: 31, label: 'Vee · stylist', exact: true, face: -Math.PI / 2, anim: 'idle', r: 1.3, noShadow: true },
      { id: 'reg_kit', site: 'sl_bench', kind: 'civ_chrome', seed: 32, label: 'Kit · waiting for a respray', exact: true, face: -Math.PI / 2, sit: true, y: 0.42, r: 1.2, noShadow: true },
      { kind: 'civ_black', site: 'sl_browse', seed: 33, exact: true, face: Math.PI / 2 + 0.3, anim: 'phone', r: 0, lod: 'far', noShadow: true },
    ],
    showroom: [
      { id: 'clerk_dov', site: 'sr_clerk', kind: 'civ_chrome', seed: 41, label: 'Dov · parts counter', exact: true, face: 0, anim: 'idle', r: 0, noShadow: true },
      { id: 'reg_ash', site: 'sr_browse', kind: 'civ_worker', seed: 42, label: 'Ash · window shopping', exact: true, face: Math.PI - 0.4, anim: 'idle', r: 1.2, noShadow: true },
      { kind: 'civ_gold', site: 'sr_sofa', seed: 43, exact: true, face: Math.PI - 0.2, sit: true, y: 0.02, r: 0, lod: 'far', noShadow: true },
      { kind: 'brawler', site: 'sr_plinth_brawler', seed: 1, exact: true, face: 0.25, anim: 'idle', y: 0.34, r: 0, noShadow: true },
      { kind: 'gunner', site: 'sr_plinth_gunner', seed: 1, exact: true, face: 0, anim: 'idle', y: 0.34, r: 0, noShadow: true },
      { kind: 'ghost', site: 'sr_plinth_ghost', seed: 1, exact: true, face: -0.25, anim: 'idle', y: 0.34, r: 0, noShadow: true },
    ],
  };
  D.residents = [];
  function spawnResidents(id) {
    for (const r of D.residents) { world.scene.remove(r.bot.root); r.bot.dispose?.(); }
    D.residents = [];
    for (const def of RESIDENTS[id] || []) {
      if (def.after && !sim.state.story.done.includes(def.after)) continue;
      if (def.when && !def.when()) continue;
      const st = world.sites.find((x) => x.id === def.site);
      if (!st || !ctx.robots?.createRobot) continue;
      let bot;
      try { bot = ctx.robots.createRobot({ kind: def.kind, tier: def.tier || 0, seed: def.seed, quality: ctx.tier?.name || 'high', ...(def.lod ? { lod: def.lod } : {}) }); } catch (e) { continue; }
      if (def.noShadow) bot.root.traverse((o) => { o.castShadow = false; });
      if (def.phase) bot.setPhase?.(def.phase);
      const p = def.exact ? st : ctx.nav?.nearest(st.x, st.z) || st;
      bot.root.position.set(p.x, world.groundAt(p.x, p.z) + (def.y || 0), p.z);
      bot.root.rotation.y = def.face ?? Math.atan2(player.pos.x - p.x, player.pos.z - p.z);
      bot.play(def.sit ? 'sit' : def.anim || 'idle', { loop: true });
      world.scene.add(bot.root);
      D.residents.push({ ...def, id: def.id || 'ambient', bot, x: p.x, z: p.z, r: def.r ?? 2.4 });
    }
  }

  let arrive = 'relay';
  function onSwap(w, id) {
    if (!unsub) cleanup(w, id);
    const sp = world.spawnPoints[arrive] || world.spawnPoints.relay || world.spawnPoints.player;
    const p = ctx.nav.nearest(sp.x, sp.z + 2.5) || sp;
    player.teleport(p.x, p.z, Math.PI);
    rig.target.copy(player.pos); rig.snap();
    G.log?.push?.(`district ${id}`);
  }

  // hop to another district through the relay tunnel; resolves true when there
  async function travel(id, { reason = 'relay', via = 'relay', spawn = null, quiet = false } = {}) {
    if (D.busy || !world.loadDistrict) return false;
    if (world.district?.id === id) return true;
    if (via === 'lift') sim.unlockDistrict(id);   // the lift bank is always open between Arcology floors
    // lifts (and the dev start-point list) go even where the sim has no district entry (B4, Home)
    const r = via !== 'relay' ? (sim.travel(id).ok ? { ok: true } : { ok: true, soft: true }) : sim.travel(id);
    if (!r.ok) {
      ui?.toast(r.reason === 'heat' ? 'Transit Relays locked' : 'District locked', 'bad', { sub: r.reason === 'heat' ? 'Lose some Heat first (4★ locks the relays)' : lockText(r.lock) || 'The story opens it' });
      audio.sfx('ui_deny');
      return false;
    }
    D.busy = true;
    player.frozen = true;
    audio.sfx('contract_accept', { vol: 0.6 });
    arrive = spawn || (via === 'dev' ? 'player' : via === 'door' ? (id === 'home' ? 'player' : 'home') : via);
    if (via === 'fade') { await fadeSwap(id); player.frozen = false; D.busy = false; return true; }
    try { await ((via === 'lift' || via === 'door' || via === 'passage') && world.liftTransition ? world.liftTransition(id, { onSwap }) : world.relayTransition(id, { onSwap })); }
    catch (e) { console.error('relay failed', e); }
    player.frozen = false;
    D.busy = false;
    if (!quiet) ui?.toast(NAMES[id] || id, 'info', { sub: reason === 'contract' ? 'Contract site' : via === 'lift' ? 'Lift' : via === 'door' ? (id === 'home' ? 'Lullaby Rest · Pod 4471' : 'The Stacks') : via === 'dev' ? 'Dev start point' : 'Transit Relay' });
    return true;
  }

  // door-slide + fade (S5 venues): a plain black fade, the doors themselves slide in the scene
  let veil = null;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  async function fadeSwap(id) {
    if (!veil) { veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;z-index:25;background:#04030a;opacity:0;pointer-events:none;transition:opacity .38s ease'; document.body.append(veil); }
    await wait(260);
    veil.style.opacity = '1';
    await wait(400);
    try { world.loadDistrict(id); onSwap(world, id); } catch (e) { console.error('fade swap failed', e); }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    veil.style.opacity = '0';
    await wait(380);
  }

  // the Stacks hostel door ↔ Home (Pod 4471): {id:'home', to:'home'} / {id:'door', to:'stacks'}
  function door(it) {
    if (!it?.to) return;
    if (G.runner.active) { ui?.toast('Finish your contract first', 'warn'); return; }
    if (sandbox() && G.sandbox) { if (it.to === 'home') G.sandbox.enterDoor(); else G.sandbox.leave(); return; }
    travel(it.to, { via: 'door' });
  }
  // story-gated connectors between the Act 4–6 districts: {id:'passage', to, story?} (P5w)
  const PASSAGE_SPAWN = { 'spine>hullside': 'airlock', 'hullside>spine': 'firmament', 'hullside>meridian': 'dock', 'meridian>hullside': 'spur' };
  function passage(it) {
    if (!it?.to) return;
    if (G.runner.active && G.runner.mission?.district !== it.to) { ui?.toast('Finish your contract first', 'warn'); return; }
    const lock = sandbox() ? sim.districtLock(it.to) : null;
    if (lock) { ui?.toast(it.label || 'Sealed', 'bad', { sub: lockText(lock) }); audio.sfx('ui_deny'); return; }
    if (!sandbox() && it.story && !sim.state.story.done.includes(it.story) && sim.state.story.mission !== it.story) { ui?.toast(it.label || 'Sealed', 'bad', { sub: 'The story opens this way' }); audio.sfx('ui_deny'); return; }
    sim.unlockDistrict(it.to);
    travel(it.to, { via: 'passage', spawn: PASSAGE_SPAWN[`${world.district?.id}>${it.to}`] || 'relay' });
  }
  // Arcology lift pads: {id:'lift', to}
  function lift(it) {
    const to = it?.to;
    if (!to) return;
    if (G.runner.active) { ui?.toast('Finish your contract first', 'warn', { sub: 'The job is on this floor' }); return; }
    travel(to, { via: 'lift' });
  }

  // the relay kiosk: pick a destination among unlocked districts
  async function relayMenu() {
    if (G.runner.active) { ui?.toast('Finish your contract first', 'warn', { sub: 'The relay takes you off the job' }); return; }
    const here = world.district?.id || 'aurum_plaza';
    const opts = sim.state.districts.unlocked.filter((d) => d !== here && (world.districts || []).includes(d));
    const next = sandbox() ? DISTRICT_ORDER.find((d) => (world.districts || []).includes(d) && sim.districtLock(d)?.level) : null;
    const note = sandbox() ? `${next ? ` Next: ${NAMES[next]} at level ${sim.districtLock(next).level}.` : ''}${sim.districtLock('hullside')?.concord ? ' Hullside, Meridian, the Helm and Landfall: restricted by Concord.' : ''}` : '';
    if (!opts.length) { ui?.toast('Transit Relay', 'info', { sub: sandbox() ? `Other districts open as you level up.${next ? ` ${NAMES[next]}: level ${sim.districtLock(next).level}` : ''}` : 'Other districts open as the story unfolds' }); return; }
    const labels = opts.map((d) => NAMES[d] || d).concat('Stay here');
    const i = await ui.dialogue.show({ speaker: 'Transit Relay', role: 'Nexus Transit', portrait: { kind: 'chrome', seed: 31 }, text: 'Destination?' + note, choices: labels });
    if (i >= 0 && i < opts.length) travel(opts[i]);
  }

  // start: build the district the save was in
  function update(dt) { for (const r of D.residents) r.bot.update(dt); }

  function boot() {
    const sb = sandbox() ? sim.state.sandbox : null;
    const want = sb?.home ? 'home' : sb?.socket ? 'socket' : sb?.venue?.id && (world.districts || []).includes(sb.venue.id) ? sb.venue.id : sim.state.districts.current;
    if (G.keepDistrict && world.district) { cleanup(world, world.district.id); return; }   // dev start point: stay where the world booted
    // the title backdrop is built before the mode is known: rebuild Aurum so the sandbox-only Bot Brokerage appears
    const stale = sandbox() && want === 'aurum_plaza' && world.district?.id === want && !world.interactables?.some((i) => i.id === 'brokerage');
    if (want && world.district && (want !== world.district.id || stale) && world.loadDistrict && (world.districts || []).includes(want)) {
      world.loadDistrict(want);
      onSwap(world, want);
    } else {
      sim.setSites(world.district?.id || 'aurum_plaza', world.sites);
      ambience(world.district?.id || 'aurum_plaza');
      spawnResidents(world.district?.id);
    }
  }

  return { respawnResidents: () => spawnResidents(world.district?.id), travel, lift, door, passage, relayMenu, boot, update, get residents() { return D.residents; }, get busy() { return D.busy; }, get id() { return world.district?.id || 'aurum_plaza'; } };
}
