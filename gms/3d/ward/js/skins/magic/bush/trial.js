// The bear's trial on dev_bush_magic.html: moods to look at, and a round that can be played with taps. A stand-in for js/game: blows cost the bear's patience, not health.
export function createTrial({ bear, player, rig, place, world, button, pose, camera, surface }) {
  let on = false, mood = null, note = '', noteT = 0, swing = 0, sway = 0; const b = bear.b, box = document.createElement('div'); box.id = 'trial'; box.style.cssText = 'position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 256px);transform:translateX(-50%);width:min(78vw,340px);text-align:center;color:#ffe9cc;font:600 14px/1.35 system-ui;text-shadow:0 1px 3px #201028;pointer-events:none;display:none';
  box.innerHTML = '<div data-n></div><div style="height:7px;margin:6px 0;border-radius:4px;background:#2a1838aa;overflow:hidden"><i data-r style="display:block;height:100%;width:0;background:#ffb04a"></i></div><div data-g style="font-size:12px;opacity:.85"></div><div data-l style="margin-top:8px;font-size:15px;min-height:2.7em"></div>'; surface.parentElement.append(box); const q = s => box.querySelector(`[data-${s}]`); q('n').textContent = bear.b.def.name;
  const ringXZ = b.ring, start = () => { mood = null; b.pose = null; on = true; bear.reset(); pose({ x: ringXZ.x + 1.0, z: ringXZ.z + 5.6, yaw: 0.17, view: 'first', pitch: 0 }); bear.begin(); box.style.display = ''; };
  button('Bear trial', e => { if (on) { on = false; bear.reset(); box.style.display = 'none'; } else start(); e.setAttribute('aria-pressed', on); });
  const NAMES = ['asleep', 'wake', 'face', 'swipe', 'stamp', 'roar', 'charge', 'guardless', 'bonk', 'putout', 'sulk', 'sit', 'pass']; let at = 0;
  button('Bear mood', e => { setMood(NAMES[at = (at + 1) % NAMES.length]); e.textContent = 'Bear: ' + NAMES[at]; });
  // shows one mood over and over, wherever he stands
  function setMood(n) { mood = n; on = false; box.style.display = 'none'; const a = bear.brain.b.def.attacks[n]; Object.assign(b, { state: a ? 'wind' : n, name: a ? n : null, attack: a || null, t: 0, u: 0, side: 1, vx: 0, vz: 0, spin: 0, carry: null, dist: 5 }); }
  const T = b.def.times, LONG = { asleep: 6, wake: T.wake, face: 6, guardless: 3.2, bonk: T.bonk, putout: T.putout, sulk: T.sulk, sit: T.sit, pass: T.pass };
  function loop(dt) { b.t += dt; const a = b.attack; let len = a ? { wind: a.wind, strike: a.strike, recover: a.recover }[b.state] : LONG[b.state]; b.u = Math.min(1, b.t / len); if (b.state === 'strike' && b.name === 'charge') { b.vx = Math.sin(b.yaw) * 5; b.vz = Math.cos(b.yaw) * 5; } else b.vx = b.vz = 0; if (b.t < len) return; b.t = b.u = 0; if (a) b.state = { wind: 'strike', strike: 'recover', recover: 'wind' }[b.state]; }
  const api = {
    get on() { return on; }, setMood, start, get mood() { return mood; }, hero: () => ({ x: player.pos.x, z: player.pos.z, r: 0.24 }),
    event(e) { if (e.type === 'line') { note = e.text; noteT = 3.4; } if (e.type === 'touched') sway = 1; if (e.type === 'out') sway = 0.4; },
    attack(i) { if (i.blow) player.push(i.dir.x * i.push, i.dir.z * i.push); else player.push(i.dir.x * i.push, i.dir.z * i.push); },
    tap() { if (!on) return false; if (swing > 0) return true; swing = 0.38; const f = { x: -Math.sin(rig.yaw), z: -Math.cos(rig.yaw) }, p = player.pos; if (bear.overlap(p.x, p.z, 1.45, { dir: f, arc: 0.9 }).length) bear.hit(13, f); return true; },
    before(dt) { void dt; if (b.carry) { player.pos.x = b.carry.x; player.pos.z = b.carry.z; } else if (!mood) bear.push(player.pos); },
    after(dt) { swing -= dt; noteT -= dt; sway *= Math.exp(-dt * 6); if (sway > 0.01) camera.rotation.z += 0.05 * sway * Math.sin(performance.now() / 40); if (!on) return; q('r').style.width = 100 * b.respect / b.def.respect.need + '%'; q('g').textContent = `Stands firm ${Math.round(b.guard)}%   Patience ${'●'.repeat(Math.max(0, b.patience))}${'○'.repeat(Math.max(0, b.def.patience - b.patience))}`; q('l').textContent = noteT > 0 ? note : ''; },
    step(dt, hero) { if (mood) { loop(dt); bear.draw(dt, hero, camera); } else bear.update(dt, hero, camera); },
  }; void world; void place; return api;
}
