// node tools/test_aim.mjs <Chrome debugging port> in a disposable browser profile
import assert from 'node:assert/strict';
import { openPage } from './lib_cdp.mjs';

for (const mobile of [false, true]) {
  const p = await openPage(process.argv[2], { w: mobile ? 440 : 1100, h: 720, dpr: 1 });
  try {
    if (!mobile) {
      await p.send('Emulation.setTouchEmulationEnabled', { enabled: false });
      await p.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 720, mobile: false, deviceScaleFactor: 1 });
    }
    await p.go('index.html?fresh=1&story=off&quality=medium&place=' + (mobile ? 'ward' : 'home'));
    await p.until('window.__ready');
    assert.equal(await p.ev(`window.w = __ward; w.game.episode.auto = w.game.thin.enabled = false;
      w.game.unlock('all'); w.pose({ view: 'third', zoom: 6 }); !!document.querySelector('#l_mouseLook')`), !mobile);
    await p.until('w.cutaway.parts.some(q => q.floor < 0 && !q.f && q.group.visible && q.meshes[0]?.mesh.material.opacity === 0.1)');
    if (!mobile) {
      const yaw = await p.ev('document.querySelector("[data-key=mouseLook] button[data-v=true]").click(); w.rig.yaw');
      for (const type of ['mousePressed', 'mouseReleased']) await p.send('Input.dispatchMouseEvent', { type, x: 550, y: 360, button: 'left', clickCount: 1 });
      await p.sleep(300);
      await p.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 610, y: 360 });
      await p.until('w.rig.yaw < ' + (yaw - 0.05), 2500);
      await p.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Escape', key: 'Escape' });
      await p.until('!document.pointerLockElement');
    }
    await p.ev(`w.setView('${mobile ? 'third' : 'first'}'); w.twin.switchWorld('magic').then(() => true)`);
    await p.until('w.twin.world === "magic" && !w.twin.switching');
    // Probe the same cast route used by the HUD and number keys, without spending a cooldown.
    assert.deepEqual(await p.ev(`(() => {
      const f = w.game.fight, list = f.mobs.list, old = list.slice(), nav = f.mobs.brain.nav;
      const sees = nav.sees, cast = f.spells.cast, results = [], p = w.player.pos;
      const yaw = w.rig.view === 'first' ? w.rig.yaw : w.player.heading - Math.PI;
      try {
        const m = { up: true, size: 1, def: { height: 1.6 } };
        list.splice(0, list.length, m);
        f.spells.cast = (id, q) => { results.push(!!q.guide); return null; };
        for (const angle of [0, 82, 95, 180, 30]) {
          const y = yaw + angle * Math.PI / 180;
          m.x = p.x - 3 * Math.sin(y); m.z = p.z - 3 * Math.cos(y);
          nav.sees = () => angle !== 30;
          f.cast(0);
        }
        return results;
      } finally { nav.sees = sees; f.spells.cast = cast; list.splice(0, list.length, ...old); }
    })()`), [true, true, false, false, false]);
    // Target travels sideways through both the wind-up and the flight.
    const miss = await p.ev(`(() => {
      const spells = w.game.fight.spells, origin = w.camera.position.clone().set(0, 2, 0);
      const target = origin.clone().setZ(-5), at = target.clone();
      let gap = Infinity;
      const c = spells.cast('spark_bolt', { origin, target, guide: out => out.copy(at),
        hooks: { trace(a, b) { gap = Math.min(gap, b.distanceTo(at)); } } });
      for (let i = 0; i < 40; i++) { at.x += 2 / 60; spells.update(1 / 60); }
      spells.cancel(c);
      return gap;
    })()`);
    assert.ok(miss < 0.25, String(miss));
    if (!mobile) {
      await p.ev('document.querySelector("#bSp0").focus()');
      for (const code of ['Digit1', 'KeyZ']) for (const type of ['keyDown', 'keyUp'])
        await p.send('Input.dispatchKeyEvent', { code, type, key: code.at(-1) });
      assert.deepEqual(await p.ev('["spark_bolt", "bubble_shield"].map(id => w.game.fight.blocked(id))'), ['wait', 'wait']);
    }
    assert.deepEqual(p.log.filter(line => line.startsWith('EXCEPTION')), []);
    console.log(mobile ? 'Touch' : 'Desktop', 'passed, nearest approach', miss);
  } finally { await p.close(); }
}
