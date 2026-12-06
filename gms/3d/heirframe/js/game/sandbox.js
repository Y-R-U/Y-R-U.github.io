import { unlinkMinutes, SANDBOX_RENT } from '../sim/game_state.js';
import { DISTRICT_NAMES } from './districts.js';

// Sandbox home loop (docs/SANDBOX.md §4–5): ⌂ Unlink to the Lullaby Rest capsule, sleep, rent toasts, head back out.
export function createSandboxHome(G, { world, ui, audio, player, overlay }) {
  const sim = G.sim, sb = sim.state.sandbox;
  let t = 0, shown;
  const atHome = () => world.district?.id === 'home';
  const nightsText = (n) => (n > 0 ? `${n} prepaid night${n === 1 ? '' : 's'} left` : sb.rentDebt ? `Rent owed: ${sb.rentDebt} cr` : `Rent ${SANDBOX_RENT} cr a night`);

  function minutes() {
    const id = world.district?.id;
    if (id === 'stacks') { const h = world.spawnPoints.home; return unlinkMinutes(id, h ? Math.hypot(h.x - player.pos.x, h.z - player.pos.z) : 0); }
    const r = world.spawnPoints.relay || world.spawnPoints.player;
    return unlinkMinutes(id, r ? Math.hypot(r.x - player.pos.x, r.z - player.pos.z) : 0);
  }
  const canUnlink = () => G.state === 'free' && !atHome() && !G.runner.active && !G.fighting && !G.districts.busy && !G.frames.busy
    && !ui.dialogue.open && !ui.panel.current && !overlay.cardOpen;

  function dock() { const pc = sim.playerCombatant(); pc.hp = pc.stats.hp; pc.shield = pc.stats.shield; }
  function wakeToast(sub) { ui.toast('Your capsule · Lullaby Rest', 'info', { sub, ms: 3400 }); }

  function request() {
    if (!canUnlink()) return;
    if (sb.unlinkAsk) { ui.hud.unlinkCard(minutes()); return; }
    go();
  }
  async function go(o = {}) {
    if (o.never) sb.unlinkAsk = false;
    if (!canUnlink()) return;
    if (sim.state.factions.heat >= 3) { ui.toast('Not with Wardens on you', 'bad', { sub: 'Lose some Heat first' }); audio.sfx('ui_deny'); return; }
    const from = world.district.id, min = minutes();
    if (!await G.districts.travel('home', { via: 'door', spawn: 'pad', quiet: true })) return;
    const r = sim.unlink(from, min);
    dock();
    wakeToast(`${r.clock.label} · ${min} min home · ${nightsText(sb.nightsPrepaid)}`);
    sim.save();
    G.log.push(`unlink ${from} ${min}m`);
  }
  async function enterDoor() {
    if (!await G.districts.travel('home', { via: 'door', quiet: true })) return;
    sim.unlink('stacks', 0);
    wakeToast(nightsText(sb.nightsPrepaid));
    sim.save();
  }
  async function leave() {
    const want = sb.from && (world.districts || []).includes(sb.from) && sim.state.districts.unlocked.includes(sb.from) ? sb.from : sim.state.districts.unlocked.includes('stacks') ? 'stacks' : 'aurum_plaza';
    if (!await G.districts.travel(want, { via: 'door', spawn: want === 'stacks' ? 'home' : 'relay', quiet: true })) return;
    sim.leaveHome();
    ui.toast(DISTRICT_NAMES[want] || want, 'info', { sub: 'Linked back in' });
    sim.save();
  }
  async function sleep() {
    const r = sim.sleep();
    if (!r.ok) { ui.toast('Not with a contract open', 'warn'); return; }
    dock();
    audio.sfx('power_down', { vol: 0.4 });
    await overlay.card(['LULLABY REST', `${r.clock.label}`, nightsText(sb.nightsPrepaid)], 2200);
    wakeToast(`Morning, ${sim.state.player.name}. ${nightsText(sb.nightsPrepaid)}`);
    sim.save();
  }

  sim.on('rent', (p) => {
    if (p.prepaid) return;
    if (p.debt) { ui.toast(`Rent owed: ${p.debt} cr`, 'warn', { sub: 'The Lullaby Rest adds it to the next bill', ms: 3600 }); audio.sfx('ui_deny'); }
    else ui.toast(`Rent −${p.paid} cr`, 'info', { sub: 'A night at the Lullaby Rest' });
  });
  const relabel = () => { const d = world.interactables?.find((i) => i.id === 'home'); if (d) d.label = 'Lullaby Rest · your capsule'; };
  const off = world.onDistrict?.((w, id) => { if (id !== 'home') sim.leaveHome(); if (id === 'stacks') relabel(); });
  relabel();

  function update(dt) {
    if ((t -= dt) > 0) return;
    t = 0.25;
    const m = canUnlink() ? minutes() : null;
    if (m !== shown) { shown = m; ui.hud.unlink(m); }
  }

  return { request, go, enterDoor, leave, sleep, update, minutes, dispose: () => off?.() };
}
