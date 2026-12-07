import * as THREE from 'three';
import { RACE } from '../data/race.js';

// S12 Portside cargo-lane time trial (sandbox only): kiosk panel, countdown, gate beacons, lap timer, best-lap ghost.
export function createRace(G, { world, ui, audio, player, robots, tier, fx, rig }) {
  const sim = G.sim;
  const gates = RACE.cps.map(([x, z]) => ({ x, z }));
  let run = null, last = null, ghostBot = null, ghostMats = [];
  const here = () => world.district?.id === RACE.district;
  const state = () => ({ ...sim.raceState(), last });

  function open() { if (here()) ui.panel.open('race', state()); }
  const refresh = () => { if (ui.panel.current === 'race') ui.panel.update(state()); };

  function makeGhost() {
    const g = sim.raceGhost();
    if (!g || !robots?.createRobot) return null;
    let bot;
    try { bot = robots.createRobot({ kind: 'rental', seed: 3, quality: tier.name === 'low' ? 'low' : 'med', lod: 'far', merged: true }); } catch (e) { return null; }
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 0.9, 1.4), transparent: true, opacity: 0.38, depthWrite: false });
    ghostMats = [mat];
    bot.root.traverse((o) => { o.castShadow = false; if (o.isMesh) o.material = mat; });
    world.scene.add(bot.root);
    bot.play?.('run', { loop: true });
    return { bot, g };
  }
  function dropGhost() { if (ghostBot) { world.scene.remove(ghostBot.bot.root); ghostBot.bot.dispose?.(); ghostBot = null; } for (const m of ghostMats) m.dispose(); ghostMats = []; }
  function beacons() {
    for (const b of run.beacons) b.remove();
    run.beacons = [];
    const c = gates[run.i], n = gates[run.i + 1];
    if (c) run.beacons.push(G.props.beacon(c.x, c.z, run.i === gates.length - 1 ? [1.0, 0.75, 0.3] : [1.0, 0.55, 0.2]));
    if (n) run.beacons.push(G.props.beacon(n.x, n.z, [0.55, 0.35, 0.2]));
  }

  function go() {
    if (run || !here()) return;
    const r = sim.raceEnter();
    if (!r.ok) { ui.toast(r.reason === 'credits' ? `Need ${r.need} cr` : r.reason === 'level' ? `Opens at level ${r.level}` : r.reason === 'contract' ? 'Finish your contract first' : 'Can\'t run now', 'warn'); audio.sfx('ui_deny'); return; }
    ui.panel.close();
    const S0 = RACE.start;
    player.teleport(S0.x, S0.z, S0.yaw); rig.target.copy(player.pos); rig.snap?.();
    run = { t: 0, go: 3.2, i: 0, rec: [], recT: 0, beacons: [], fee: r.fee };
    ghostBot = makeGhost();
    if (ghostBot) { const p = ghostBot.g.pts; ghostBot.bot.root.position.set(p[0], world.groundAt(p[0], p[1]), p[1]); }
    player.frozen = true;
    beacons();
    ui.sting('Lane run', `${gates.length} gates · ${r.fee} cr entry${ghostBot ? ' · ghost on' : ''}`, 'alert', 1800);
    sim.save();
  }
  function stop() {
    if (!run) return;
    for (const b of run.beacons) b.remove();
    run = null; player.frozen = false; dropGhost(); ui.meter.hide();
  }
  function scratch(why) {
    if (!run) return;
    sim.raceAbort(); stop(); sim.save();
    ui.toast('Run scratched', 'warn', { sub: why, ms: 2600 });
  }
  function finish() {
    const t = run.t, rec = run.rec;
    stop();
    const r = sim.raceFinish(t, rec);
    if (!r.ok) return;
    last = r;
    const ord = `${r.place}${['st', 'nd', 'rd'][r.place - 1] || 'th'}`;
    ui.sting(r.place === 1 ? 'Lap record!' : `${ord} place`, `${t.toFixed(1)} s${r.pb ? ' · personal best' : ''}`, r.place === 1 ? 'unlock' : r.pay ? 'info' : 'alert', 2600);
    if (r.pay) { ui.toast(`Purse · +${r.pay} cr`, 'gold', { sub: `${ord} of ${r.field} · entry was ${r.fee} cr`, ms: 3200 }); audio.sfx('credits'); }
    else ui.toast('No purse this time', 'info', { sub: `${ord} of ${r.field} · the top four get paid`, ms: 2800 });
    sim.save();
    setTimeout(() => { if (here() && !run && G.state === 'free' && !ui.panel.current && Math.hypot(player.pos.x - RACE.start.x, player.pos.z - RACE.start.z) < 12) open(); }, 2200);
  }

  function update(dt) {
    if (!run) return;
    if (!here() || sim.state.contract || G.state !== 'free') { scratch(!here() ? 'You left Portside' : 'Something else came up'); return; }
    if (ui.panel.current || ui.dialogue.open) return;
    if (run.go > 0) {
      const b = Math.ceil(run.go);
      run.go -= dt;
      if (Math.ceil(run.go) !== b && run.go > 0) { ui.toast(String(Math.ceil(run.go)), 'warn', { ms: 700 }); audio.sfx('ui_click'); }
      if (run.go <= 0) { player.frozen = false; ui.toast('GO!', 'good', { ms: 900 }); audio.sfx('contract_accept'); }
      return;
    }
    run.t += dt;
    if ((run.recT -= dt) <= 0) { run.recT += 1 / RACE.ghostHz; run.rec.push(+player.pos.x.toFixed(1), +player.pos.z.toFixed(1)); }
    if (ghostBot) {
      const { pts, hz } = ghostBot.g, f = run.t * hz, i = Math.min(Math.floor(f), pts.length / 2 - 2), u = Math.min(1, f - i);
      if (i >= 0) {
        const x = pts[i * 2] + (pts[i * 2 + 2] - pts[i * 2]) * u, z = pts[i * 2 + 1] + (pts[i * 2 + 3] - pts[i * 2 + 1]) * u, r = ghostBot.bot.root;
        const dx = x - r.position.x, dz = z - r.position.z, sp = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
        if (sp > 0.2) r.rotation.y = Math.atan2(dx, dz);
        r.position.set(x, world.groundAt(x, z), z);
        ghostBot.bot.setMove?.(Math.min(1, sp / (ghostBot.bot.runSpeed || 4.5)), sp);
        ghostBot.bot.update?.(dt);
        ghostBot.bot.root.visible = f < pts.length / 2;
      }
    }
    const c = gates[run.i];
    if (Math.hypot(c.x - player.pos.x, c.z - player.pos.z) < 4.5) {
      run.i++;
      audio.sfx('ui_confirm', { vol: 0.7 });
      fx?.ring(new THREE.Vector3(c.x, world.groundAt(c.x, c.z) + 0.1, c.z), 3, 0xffa050, 0.4);
      if (run.i >= gates.length) { finish(); return; }
      beacons();
    }
    if (run.t > RACE.ref * 3) { scratch('Too slow · the lanes reopen to traffic'); return; }
    const best = sim.state.sandbox.race.best;
    ui.meter.set({ label: `Gate ${run.i + 1} / ${gates.length}`, value: run.i / gates.length, kind: 'escort', text: `${run.t.toFixed(1)}s`, sub: best ? `best ${best.toFixed(1)}s` : 'first lap' });
  }

  const objective = () => (run && run.go <= 0 ? { x: gates[run.i].x, z: gates[run.i].z, label: `Gate ${run.i + 1}` } : null);
  function interact(n) { if (n.id !== 'race') return false; if (!run) open(); return true; }
  const subs = [ui.on('race:go', go)];
  const off = world.onDistrict?.(() => { if (run) scratch('You left Portside'); last = null; });

  return { open, interact, update, objective, refresh, get running() { return !!run; }, get ghost() { return ghostBot?.bot.root || null; }, scratch, dispose() { stop(); off?.(); for (const u of subs) u?.(); } };
}
