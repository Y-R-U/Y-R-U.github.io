// node tools/net/test-interp.mjs — the state-stream maths and room options, no browser.
import { unwrap16, RemoteTrack, DELAY_MIN, DELAY_MAX } from '../../js/net/interp.js';
import { normalise, defaultsFor, roomPlane, planeRefusal } from '../../js/net/options.js';
import { Aircraft } from '../../js/flight/aircraft.js';
import { unpackState, packExt, readExt, EXT_BYTES, FLAG } from '../../js/flight/netstate.js';
import { packTraffic, unpackTraffic } from '../../js/net/session.js';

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

// POLISH3: the host's traffic batch (AI + autopilot-held peers) carries a STOVL trailer; old clients read only the entries
{
  const jet = new Aircraft({ type: 'f35' }), cub = new Aircraft({ type: 'c172' });
  jet.nozzle = 0.8; jet.liftFan = 1;
  const ext = (a) => (process.argv.includes('--falsify=trailer') || !a.P.stovl ? null : packExt(a, new Uint8Array(EXT_BYTES), 0));
  const b = packTraffic([{ id: 'ai7', bytes: cub.packState({ roomTimeMs: 10 }), ext: ext(cub) }, { id: 'p:abc', bytes: jet.packState({ roomTimeMs: 10 }), ext: ext(jet) }]);
  const got = unpackTraffic(b);
  ok(got.length === 2 && got[0].state.nozzle === undefined && Math.abs(got[1].state.nozzle - 0.8) < 0.01 && got[1].state.fan === 1, `a held/AI F-35's nozzle and fan ride the traffic batch (${got[1]?.state.nozzle?.toFixed(3)})`);
  const dec = new TextDecoder(), old = []; let o = 2;   // the pre-POLISH3 reader, verbatim
  for (let i = 0; i < b[1] && o < b.length; i++) { const n = b[o++], id = dec.decode(b.subarray(o, o + n)); o += n; old.push({ id, state: unpackState(b.subarray(o, o + 32)) }); o += 32; }
  ok(old.length === 2 && old[1].id === 'p:abc' && Math.abs(old[1].state.pos.y - jet.pos.y) < 0.2, 'an older client reads the same two entries and ignores the trailer');
  const spit = new Aircraft({ type: 'spitfire' }), sv = new Aircraft({ type: 'spitfire' });
  spit.gearWant = 0; sv.ctl.gear = 1;
  sv.applyRemote([{ ...unpackState(spit.packState({ roomTimeMs: 0 })), t: 0 }], 0);
  ok(sv.ctl.gear === 0, 'a remote Spitfire with its gear up: the rig control (ctl.gear) goes up too');
}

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
