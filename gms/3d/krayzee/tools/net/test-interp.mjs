// node tools/net/test-interp.mjs — the state-stream maths and room options, no browser.
import { unwrap16, RemoteTrack, DELAY_MIN, DELAY_MAX } from '../../js/net/interp.js';
import { normalise, defaultsFor, roomPlane, planeRefusal } from '../../js/net/options.js';
import { Aircraft } from '../../js/flight/aircraft.js';
import { unpackState, packExt, readExt, EXT_BYTES, FLAG } from '../../js/flight/netstate.js';

let fails = 0;
const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) fails++; };

ok(unwrap16(65530, 65540) === 65530 && unwrap16(4, 65540) === 65540 && unwrap16(10, 65530) === 65546, 'u16 room time unwraps across the 65.5 s wrap');
ok(unwrap16(100, 20) === 100, 'a sender slightly ahead stays ahead, not 65 s behind');

const ac = new Aircraft();
const tr = new RemoteTrack();
let rt = 200000;
for (let i = 0; i < 30; i++) {
  ac.pos.set(i * 3.33, 300, 0); ac.vel.set(50, 0, 0);
  const st = unpackState(ac.packState({ roomTimeMs: rt }));
  tr.push(st, rt + 40);
  rt += 66.7;
}
ok(tr.delay >= DELAY_MIN && tr.delay < 130, `steady 40 ms lateness keeps the delay near 100 ms (${tr.delay.toFixed(0)})`);
ok(!tr.push(unpackState(ac.packState({ roomTimeMs: rt - 500 })), rt), 'old packet dropped');
const view = new Aircraft();
const state = view.applyRemote(tr.samples, tr.renderMs(rt));
ok(state === 'interp' && Math.abs(view.pos.x - (tr.renderMs(rt) - (rt - 30 * 66.7)) / 66.7 * 3.33) < 1.5, 'interpolated position sits on the path');

const jt = new RemoteTrack();
rt = 1000;
for (let i = 0; i < 60; i++) { jt.push(unpackState(ac.packState({ roomTimeMs: rt })), rt + 40 + (i % 2 ? 120 : 0)); rt += 66.7; }
ok(jt.delay > 200 && jt.delay <= DELAY_MAX, `jitter grows the delay toward 300 ms (${jt.delay.toFixed(0)})`);
ok(jt.health(rt + 100) === 'live' && jt.health(rt + 800) === 'lost' && jt.health(rt + 3000) === 'autopilot', 'live → lost → autopilot');

// F2: STOVL nozzle + lift fan ride 2 bytes after the 32; the remote poses them at the render time, not the newest packet
const f35 = new Aircraft({ type: 'f35' }), ft = new RemoteTrack();
rt = 50000;
for (let i = 0; i <= 15; i++) {
  f35.pos.set(0, 30, 0); f35.vel.set(0, 0, 0); f35.nozzle = i / 15; f35.liftFan = Math.min(1, i / 7.5);
  const x = new Uint8Array(32 + EXT_BYTES); x.set(f35.packState({ roomTimeMs: rt })); packExt(f35, x);
  ft.push(readExt(unpackState(x), x), rt + 40); rt += 66.7;
}
const fv = new Aircraft({ type: 'f35' });
const rms = tr.renderMs.call(ft, rt), want = (rms - (rt - 16 * 66.7)) / 66.7 / 15;
fv.applyRemote(ft.samples, rms);
ok(Math.abs(fv.nozzle - want) < 0.02 && fv.nozzle < 0.97, `remote F-35 nozzle is interpolated at the render time (${fv.nozzle.toFixed(3)} vs ${want.toFixed(3)})`);
ok(Math.abs(fv.liftFan - 1) < 0.01, 'lift-fan doors arrive (open)');
const old = unpackState(f35.packState({ roomTimeMs: rt }));
ok(readExt(old, f35.packState({ roomTimeMs: rt })).nozzle === undefined, 'a 32-byte packet (old sender / non-STOVL) carries no nozzle');
f35.gearWant = 0;
const up = unpackState(f35.packState({ roomTimeMs: rt, ramp: true }));
ok(!(up.flags & FLAG.gear) && up.flags & FLAG.ramp, 'gear-up and ramp-open flags travel');
fv.applyRemote([{ ...up, t: 0 }], 0);
ok(fv.gearWant === 0 && fv.rampWant === 1, 'remote jet shows gear up, remote Herc ramp open');

ok(roomPlane({ airport: 'farm' }, 'jumbo') === 'c172' && planeRefusal({ airport: 'farm' }, 'jumbo')?.quip.includes('Mudge'), 'a farm room refuses the Jumbo (Mudge) and falls back to the Runabout');
ok(roomPlane({ airport: 'palace' }, 'f35') === 'f35' && roomPlane({ airport: 'palace' }, 'c172') === 'tiger', 'a Palace Lawn room takes the F-35 (vertical), not the Runabout');
ok(normalise({ airport: 'mars' }).airport === 'royal' && normalise({ airport: 'farm', runway: '04' }).runway === 'wind', 'room airport allowlist; runway choice is C-Tower 1 only');

const j = normalise({ type: 'joust', maxPlayers: 8, traffic: 'busy', decrees: ['all_bathtubs'] }, 'king');
ok(j.maxPlayers === 2 && j.traffic === 'none' && j.decrees.length === 1, 'joust fixes traffic and players; a King keeps a decree');
const g = normalise({ type: 'garden', protection: 'realistic', aircraft: ['airliner'], ranked: true }, 'baron');
ok(g.protection === 'rubber' && g.aircraft.join() === 'ultralight,light' && !g.ranked, 'garden fixes protection and classes; a Baron cannot host ranked');
ok(defaultsFor('strict').minutes === 12 && defaultsFor('open').minutes === 0, 'type defaults come from data/modes.js');

console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
