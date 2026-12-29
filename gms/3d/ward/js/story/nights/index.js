// The fourth chapter: something to wear, being fetched from the station and driven home, the morning after, and coming back to the ward. When each scene begins and what its
// steps do; the words are in lines.json, the steps in scenes.js. Fetched once the chapter before has been. K: what ../index.js lends, as for ../walks/index.js, and hero()'s clothes.
import * as THREE from 'three';
import { SCENES, FETCHED, MORNINGS } from './scenes.js';
import { land } from '../../engine/land.js';
const PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), far = (a, x, z) => Math.hypot(a.x - x, a.z - z), SOON = 900;
// how the two of them look when the phone rings at three in the morning: a coat over the pyjamas, and whichever slippers stood by the door
const NIGHT = { mum: { outfit: 'coat', top: '#5a3f52', shoes: '#7c6552' }, dad: { outfit: 'coat', top: '#565049', shoes: '#e39ab0' } }, JOAN = { back1: 'b1_joan', back2: 'b2_joan', back3: 'b3_joan', back4: 'b4_joan' };

export async function createNights(K) {
  const { rec, D, game, player, rig, ops, sound, story } = K, F = new THREE.Vector3(), V = new THREE.Vector3(), L = await fetch(new URL('./lines.json', import.meta.url)).then(r => r.json()); K.learn(L, 'nights'); rec.used ||= {};
  let stage = null, cast = null, drive = null, t = 0, tick = 0, ready = false, want = false, opener = null, pile = null, arms = 0, held = 0, tape = 0, since = 0, sits = null, paper = null;
  const at = () => stage?.place.id, hero = () => player.pos, folk = () => at() === 'station' || at() === 'unit' ? stage.folk : null, family = () => K.home()?.family, watch = () => K.eye(), feel = (n, mood) => { if (n) { n.mood = mood; n.person.face?.feel(mood); } }, toward = n => Math.atan2(hero().x - n.def.x, hero().z - n.def.z), room = (x = hero().x, z = hero().z) => stage.place.roomAt(x, z);
  const who = id => K.who(id), calm = () => stage && !K.running() && !K.talking() && stage.twin.world === 'real' && !stage.twin.switching && !game.episode.sensing && !game.busy && !game.paused && !player.hold;

  // the officers belong to the station and the parents to this file: one crew for a scene
  const of = n => cast?.list.includes(n) ? cast : folk().crew, crew = { get list() { return [...folk().crew.list, ...(cast?.list || [])]; }, of: id => cast?.of(id) || folk().crew.of(id), get quiet() { return folk()?.crew.quiet; }, set quiet(v) { if (folk()) folk().crew.quiet = v; if (cast) cast.quiet = v; }, ...Object.fromEntries(['go', 'place', 'show', 'pose', 'stare', 'walk'].map(k => [k, (n, ...a) => of(n)[k](n, ...a)])) };
  const party = () => folk() ? crew : family();
  async function make(s, ids) { if (cast && ids.every(id => cast.of(id))) return; cast?.dispose(); cast = null; const { createFamily, FAMILY } = await import('../../people/family.js'), f = await createFamily({ ...K.stageFor(s), cast: FAMILY.filter(d => ids.includes(d.id)).map(d => ({ ...d, x: -0.4, z: 9.7, who: { ...d.who, ...(at() === 'station' && NIGHT[d.id]) } })) }); if (stage !== s) { f.dispose(); return; } cast = f; for (const n of f.list) { f.show(n, false); feel(n, 'worry'); } K.faces([...f.list, ...folk().crew.list]); }

  // where there is room to stand in front of the hero, in the same room and not in anybody's way
  function front(d = 1.6, side = 0, me = null) { const p = hero(); for (const [k, r] of [[0, d], [0.45, d], [-0.45, d], [0.9, d], [-0.9, d], [0, d + 0.5], [0, d - 0.35], [1.4, d], [-1.4, d], [2.1, d], [-2.1, d], [2.9, d]]) { const y = rig.yaw + side + k, x = p.x - Math.sin(y) * r, z = p.z - Math.cos(y) * r; if (stage.world.free(x, z) && room(x, z) === room() && !(party()?.list || []).some(o => o !== me && o.here && far(o.def, x, z) < 0.55)) return { x, z }; } return stage.world.nearestFree(p.x - Math.sin(rig.yaw) * d, p.z - Math.cos(rig.yaw) * d); }
  const look = n => { n.gaze = watch; n.def.yaw = () => toward(n); }, rise = n => { if (n.still) party().pose(n, 'stand'); };
  const come = (n, d = 1.65, side = 0, pace = 1.15) => { rise(n); look(n); const now = far(hero(), n.def.x, n.def.z); if (now < d + 0.35 && now > 0.9 && room(n.def.x, n.def.z) === room()) { n.path = []; return; } const k = d / Math.max(now, 0.1), mine = { x: hero().x + (n.def.x - hero().x) * k, z: hero().z + (n.def.z - hero().z) * k }, s = !side && room(n.def.x, n.def.z) === room() && stage.world.free(mine.x, mine.z) && !party().list.some(o => o !== n && o.here && far(o.def, mine.x, mine.z) < 0.55) ? mine : front(d, side, n); party().walk(n, s.x, s.z, { yaw: () => toward(n), pace }); };
  const send = (n, x, z, yaw = null, pace = 1.1) => { rise(n); n.gaze = yaw === null ? watch : null; party().walk(n, x, z, { yaw: yaw === null ? () => toward(n) : yaw, pace }); };
  const rest = n => { n.gaze = null; if (typeof n.def.yaw === 'function') n.def.yaw = n.o.rotation.y; };

  // ---- what Mum carries over her arms, and what somebody reads on a plastic chair
  const mesh = (g, color, roughness = 0.9) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness })); m.castShadow = m.receiveShadow = false; return m; };
  function fold(w, h, d, r, color) { const s = new THREE.Shape(), a = w / 2 - r, b = d / 2 - r; s.absarc(a, b, r, 0, PI / 2); s.absarc(-a, b, r, PI / 2, PI); s.absarc(-a, -b, r, PI, PI * 1.5); s.absarc(a, -b, r, PI * 1.5, PI * 2); const g = new THREE.ExtrudeGeometry(s, { depth: h * 0.35, bevelEnabled: true, bevelThickness: h * 0.33, bevelSize: h * 0.33, bevelSegments: 4, curveSegments: 5 }).rotateX(-PI / 2); return mesh(g, color); }
  // jeans, a jumper, a pair of socks. Folded by somebody who irons: flat, and not quite in line
  function clothes() {
    const g = new THREE.Group(), add = (m, x, y, ry = 0) => { m.position.set(x, y, 0); m.rotation.y = ry; g.add(m); return m; }, woman = story().hero === 'woman', weave = (base, dark, step, rib) => { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); k.fillStyle = base; k.fillRect(0, 0, 128, 128); k.fillStyle = dark; for (let i = 0; i < 128; i += step) for (let j = 0; j < 128; j += rib) { k.globalAlpha = 0.12 + ((i * 7 + j * 13) % 11) / 42; k.fillRect(i, j, step * 0.5, rib * 0.62); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const denim = weave('#54709a', '#24364f', 4, 4), wool = weave('#a8483c', '#5a1f19', 8, 6), piece = (w, h, d, map) => { const m = fold(w, h, d, 0.018, '#ffffff'); m.material.map = map; return m; };
    [[0.25, 0.015, 0.21, 0, 0.02], [0.246, 0.014, 0.206, 0.003, -0.02], [0.25, 0.015, 0.208, -0.002, 0.03]].forEach(([w, h, d, x, y], i) => add(piece(w, h, d, denim), x, i * 0.0155, y)); [[0.245, 0.017, 0.215, 0.004, -0.03], [0.238, 0.017, 0.208, -0.004, 0.04], [0.235, 0.015, 0.2, 0.002, 0.01]].forEach(([w, h, d, x, y], i) => add(piece(w, h, d, wool), x, 0.049 + i * 0.0175, y));
    if (woman) add(fold(0.236, 0.003, 0.04, 0.01, '#e0d6c0'), 0.002, 0.1035, 0.01); else { const c = add(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 20, PI).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: wool, roughness: 0.95 })), 0, 0.105); c.position.z = -0.055; }
    for (const [x, z, y] of [[0.055, 0.03, 0.4], [0.082, 0.012, 1.1]]) { const s = add(mesh(new THREE.CapsuleGeometry(0.017, 0.045, 4, 10).rotateZ(PI / 2), '#d8d5cb'), x, 0.118, y); s.position.z = z; } return g;
  }
  const settleIn = async o => { const f = K.stageFor(stage); f.adopt(o); o.userData.dynamic = true; await f.prepare?.(o); return o; }, scrap = o => { o?.removeFromParent(); o?.traverse(m => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); };
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), a = new THREE.Quaternion();
  // both forearms out in front, or one of them to show what is on the wrist
  function pose(dt) {
    held += (arms - held) * (1 - Math.exp(-dt * 4)); const m = pile && family()?.of('mum'); if (m && held > 0.01) { const B = m.person.rig.B; for (const [s, g] of [['l', 1], ['r', -1]]) { B['upperarm_' + s].quaternion.slerp(a.setFromAxisAngle(X, -0.12).multiply(q.setFromAxisAngle(Y, -g * 0.10)), held); B['lowerarm_' + s].quaternion.slerp(a.setFromAxisAngle(X, -1.38).multiply(q.setFromAxisAngle(Y, -g * 0.62)), held); } pile.visible = held > 0.4 && m.here; B.hand_l.updateWorldMatrix(true, false); B.hand_r.updateWorldMatrix(true, false); V.setFromMatrixPosition(B.hand_l.matrixWorld).add(F.setFromMatrixPosition(B.hand_r.matrixWorld)).multiplyScalar(0.5); m.o.worldToLocal(V); pile.position.set(V.x, V.y + 0.035, V.z + 0.01); } else if (pile) pile.visible = false;
    const d = cast?.of('dad'); if (d && (tape || d.tape > 0.01)) { d.tape = (d.tape || 0) + (tape - (d.tape || 0)) * (1 - Math.exp(-dt * 4)); const B = d.person.rig.B; B.upperarm_l.quaternion.slerp(a.setFromAxisAngle(X, -0.35).multiply(q.setFromAxisAngle(Y, -0.15)), d.tape); B.lowerarm_l.quaternion.slerp(a.setFromAxisAngle(X, -1.45).multiply(q.setFromAxisAngle(Y, -0.75)), d.tape); }
  }

  const DO = {
    // ---- clothes
    async pile() { if (!pile) { const o = await settleIn(clothes()); pile = o; family().of('mum').o.add(o); } arms = 1; }, mumBrings() { const m = family().of('mum'); feel(m, 'soft'); come(m, 1.5, 0, 1.35); }, async near() { const m = family().of('mum'); for (let i = 0; i < 30 && stage && (far(hero(), m.def.x, m.def.z) > 2.6 || room(m.def.x, m.def.z) !== room()); i++) await K.wait(0.15); }, pileGone() { arms = 0; }, mumTurns() { const m = family().of('mum'); m.gaze = null; m.def.yaw = wrap(toward(m) + PI * 0.92); },
    async dress() { const S = story(); S.own = 1; K.wear('casual'); sound.play('sheets'); await K.dress(); }, sleeve() { rig.pitch = -0.12; K.sleeve(true); }, sleeveDone() { K.sleeve(false); }, mumLooks() { const m = family().of('mum'); look(m); feel(m, 'smile'); }, dadPeeks() { const d = family().of('dad'); feel(d, 'smile'); come(d, 2.2, 0.7, 1.3); }, done() { for (const n of family().list) rest(n); scrap(pile); pile = null; },

    // ---- the station
    boxCome() { const c = who('constable'), s = who('sergeant'); if (far(c.def, 1.78, 3.4) > 3.6) crew.place(c, 1.63, 0.7, 0); send(c, 1.8, 3.3); c.carry = true; feel(c, 'worry'); desk(s); }, async keyCome() { const s = who('sergeant'), c = who('constable'); feel(s, 'soft'); send(s, 1.78, 4.15); if (far(c.def, 1.25, 2.6) > 5) crew.place(c, 1.5, -0.4, 0); send(c, 1.2, 2.7); },
    door() { sound.play('door', 0.2); folk().door.set(true); if (opener) { opener(); opener = null; } const h = game.after.state.held; if (h) h.free = true; }, aside() { settled(); send(who('sergeant'), -1.5, 6.3); send(who('constable'), -2.35, 7.1); },
    enters() { const d = who('dad'); crew.place(d, -0.4, 9.75, PI); sound.play('bell', K.pan(d.def)); sound.play('door', K.pan(d.def)); feel(d, 'soft'); come(d, 1.7, 0, 1.2); },
    meet() { const [m, o] = SCENES[rec.scene].waiting.map(who); if (sits) { m.gaze = watch; feel(m, rec.scene === 'again' ? 'tired' : 'soft'); return; } feel(m, 'soft'); come(m, o ? 2.2 : 1.6, o ? -0.2 : 0); if (o) { feel(o, 'soft'); come(o, 2.3, 0.25); } }, here() { const d = who('dad'); if (!d.here || far(hero(), d.def.x, d.def.z) > 3) { const s = front(1.6, 0, d); crew.place(d, s.x, s.z, 0); d.def.yaw = d.o.rotation.y = toward(d); } look(d); settled(); },
    tape() { tape = 1; }, tapeDone() { tape = 0; feel(who('dad'), 'soft'); }, toCounter() { send(who('sergeant'), -1.5, 6.3); }, box() { const c = who('constable'); c.carry = true; feel(c, 'soft'); come(c, 1.5, 0.7); }, tea() { const c = who('constable'); feel(c, 'soft'); look(c); },
    async leave() { for (const id of SCENES[rec.scene].waiting) { const n = who(id); n.gaze = null; send(n, id === 'mum' ? -0.9 : -0.2, 9.75, 0, 1.25); } ops.view(SCENES[rec.scene].waiting[0]); sound.play('door', -0.2); await K.wait(1.7); },
    async driveOn() { drive ||= (await import('./drive.js')).createDrive(K.hud); K.riding(true); drive.start(); sound.world('car', 2.2); sound.rev(1); setTimeout(() => sound.play('slam', 0.4), 500); setTimeout(() => sound.play('slam', -0.4), 1500); },
    redLight() { drive.halt(); sound.rev(0); setTimeout(() => drive?.on && sound.play('ticks'), 1500); }, mist() { drive.mist(true); }, greenLight() { drive.mist(false); drive.go(); sound.rev(1); }, driveOff() { drive.slow(); sound.rev(0); drive.dark(); sound.world(null, 1.6); setTimeout(() => sound.play('slam', 0.3), 900); },

    // ---- the unit
    comes() { const n = who(SCENES[rec.scene].waiting[0]); feel(n, 'soft'); come(n, 1.65, rec.scene === 'collect' ? 0.45 : 0); }, goes() { const n = who(SCENES[rec.scene].waiting[0]), p = aside(n); send(n, p.x, p.z, Math.atan2(p.x - hero().x, p.z - hero().z)); }, desmond() { const n = who('desmond'); n.job = null; n.key = false; feel(n, 'smile'); if (far(hero(), n.def.x, n.def.z) > 3 || room(n.def.x, n.def.z) !== room()) { const p = aside(n); crew.place(n, p.x, p.z, 0); } come(n, 1.6, rec.scene === 'collect' ? -0.35 : 0); },
    // his tape has been in an envelope at the desk
    tapeBack() { who('dad').own.roll.visible = true; tape = 1; }, carOn() { tape = 0; sound.play('slam', 0.4); setTimeout(() => sound.play('slam', -0.4), 900); setTimeout(() => { if (at() === 'unit') { sound.world('car', 2); sound.rev(1); } }, 1300); K.riding(true); }, carOff() { sound.rev(0); sound.world(null, 1.4); setTimeout(() => sound.play('slam', 0.3), 900); },

    // ---- the morning after
    sitUp() { ops.low(0); }, dadDoor() { const d = family().of('dad'); rise(d); family().place(d, -0.9, -7.6, -PI / 2); feel(d, 'soft'); come(d, 2.0, 0.8, 1.2); },

    // ---- the ward
    atBedside() { const n = who('nurse'); if (!n.here || far(n.def, -2.5, 0.12) > 0.4) ops.place(['nurse', -2.5, 0.12, 'hero']); n.gaze = watch; ops.lids([1, 0.6]); K.faces([n, who('doctor')]); }, staffGo2() { ops.walk(['doctor', [[-0.7, 2.6], [0.6, 3.5]]]); ops.walk(['nurse', [[-1.2, 0.5], [0.4, 2.9]]]); },
    staffBack() { const c = K.crew(); for (const [id, x, z, y] of [['nurse', 1.9, 3.15, 2.6], ['doctor', 1.95, -0.85, 1.72]]) { c.place(who(id), x, z, y); who(id).gaze = null; } },
  };
  // a free spot some way off that the hero is not looking at
  function aside(n) { const p = hero(); let best = null; for (const d of [3.4, 2.7, 4.4]) for (let k = 0; k < 9 && !best; k++) for (const g of [1, -1]) { const y = rig.yaw + PI - g * k * 0.22, x = p.x - Math.sin(y) * d, z = p.z - Math.cos(y) * d; if (!best && stage.world.free(x, z) && room(x, z) === room() && !folk().crew.list.some(o => o !== n && far(o.def, x, z) < 0.6)) best = { x, z }; } return best || front(2.6, 0, n); }
  // the two of them by the counter. The hero may be standing in the only way there: then they are simply there, if he is not looking
  function settled() { for (const [id, x, z] of [['sergeant', -1.5, 6.3], ['constable', -2.35, 7.1]]) { const n = who(id), p = hero(), off = (a, b) => Math.abs(wrap(Math.atan2(p.x - a, p.z - b) - rig.yaw)); if (far(n.def, x, z) > 0.4 && off(x, z) > 0.75 && off(n.def.x, n.def.z) > 0.6) { rise(n); crew.place(n, x, z, 0); look(n); } } }
  // she sits at her crossword, if the chair is where it belongs
  function desk(s) { if (stage.twin.sim.get('deskchair1').step) { crew.place(s, -1.9, 3.6, 1.2); s.gaze = watch; return; } if (s.still) crew.pose(s, 'stand', undefined, true); crew.place(s, -2.8, 4.25, 0); crew.pose(s, 'sit', { seat: 0.49, depth: 0.28, recline: -0.06 }, true); s.gaze = null; }
  const ENTER = {
    awake() { ops.lids([1, 0.6]); },
    async night() {
      const S = SCENES[rec.scene], begun = rec.mark && rec.mark !== 'start', f = folk(); await make(stage, S.waiting); if (!folk() || !cast) return; for (const n of f.crew.list) { n.job = null; n.bend = 0; n.key = false; n.gaze = n.mouth = null; n.talk = 0; } f.crew.quiet = true; sits = null;
      if (!begun) { if (room() !== 'cell1') { const c = stage.place.spawns.cell; player.teleport(c.x, c.z); } if (far(hero(), 3.75, 3.7) > 0.9) { await ops.lids([0, 0.35]); player.teleport(3.75, 3.75); } rig.yaw = PI / 2; rig.pitch = 0; } else { f.door.set(true, true); if (room() !== 'lobby') player.teleport(0.9, 7.3); for (const [id, x, z] of [['sergeant', -1.5, 6.3], ['constable', -2.35, 7.1]]) { const n = f.crew.of(id); rise(n); crew.place(n, x, z, 0); look(n); } }
      if (S.hidden && !begun) for (const n of cast.list) cast.show(n, false); else S.waiting.forEach((id, i) => { const n = cast.of(id); if (['quiet', 'again'].includes(rec.scene) && !stage.twin.sim.get('plasticchair7').step) { sits = n; crew.place(n, -2.84, 9.96, PI); crew.pose(n, 'sit', { seat: 0.46, depth: 0.27, recline: rec.scene === 'again' ? 0.12 : 0.02 }, true); if (rec.scene === 'quiet') read(n); } else { const [x, z] = i ? [-0.75, 8.6] : { fridge: [-3.2, 8.3], ward: [-1.7, 9.2], tidy: [-1.3, 7.7] }[rec.scene] || [0.35, 8.2]; crew.place(n, x, z, PI); n.def.yaw = () => toward(n); } }); ops.lids([1, 0.6]);
    },
    async visit() { await make(stage, SCENES[rec.scene].waiting); if (!folk() || !cast) return; for (const n of folk().crew.list) n.gaze = n.mouth = null; folk().quiet = true; for (const n of cast.list) { if (n.own.roll) n.own.roll.visible = false; const p = aside(n); crew.place(n, p.x, p.z, 0); look(n); } ops.lids([1, 0.6]); },
    inBed() { const s = stage.place.spawns.bed, m = family(), first = { up_first: 'mum', up_home: 'mum', up_jeans: 'mum', up_porridge: 'dad' }[rec.scene]; player.teleport(s.x, s.z); player.face(s.yaw); rig.yaw = s.yaw; rig.pitch = 0.12; if (rig.view !== 'first') game.view?.('first'); ops.low(0.8, true); for (const n of m.list) { n.job = null; n.bend = 0; rise(n); feel(n, 'soft'); } if (first) { const n = m.of(first), p = front(1.9, 0, n); m.place(n, p.x, p.z, 0); n.def.yaw = n.o.rotation.y = toward(n); look(n); } },
    byBed() { const n = who('nurse'); K.crew().pose(n, 'stand', undefined, true); ops.place(['nurse', -2.5, 0.12, 'hero']); feel(n, rec.scene === 'back2' ? 'worry' : 'soft'); if (rec.mark && rec.mark !== 'start') ops.lids([1, 0.8]); },
  };
  function read(n) { const c = document.createElement('canvas'); c.width = 96; c.height = 72; const g = c.getContext('2d'); g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, 96, 72); g.fillStyle = '#5a5750'; for (let i = 0; i < 9; i++) g.fillRect(5, 8 + i * 6.6, 38, 2); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x * 3 + y * 5) % 7 < 2 ? '#26241f' : '#f6f3ea'; g.fillRect(50 + x * 5, 12 + y * 5, 4.4, 4.4); } const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; const o = mesh(new THREE.PlaneGeometry(0.30, 0.225), '#ffffff'); o.material.map = m; o.material.side = THREE.DoubleSide; settleIn(o).then(() => { if (sits === n) { o.position.set(0, 0.70, 0.22); o.rotation.x = -1.05; n.o.add(o); paper = o; } }); }

  const CHECK = { inLobby: () => sits ? far(hero(), sits.def.x, sits.def.z) < 3.3 : hero().z > 6.0 && hero().x < 2.5 }, TARGET = { inLobby: 'wayOut' };
  const PLACES = {
    slippers: () => { const d = who('dad') || who('mum'); return d && F.set(d.def.x, land.at(d.def.x, d.def.z) + 0.12, d.def.z); }, tape: () => { const b = who('dad')?.person.rig.B.hand_l; return b ? F.setFromMatrixPosition(b.matrixWorld) : null; }, blanket: () => { const e = stage.twin.sim.get('cellblanket1'); return F.set(e.x, 0.6, e.z); },
    wayOut: () => { const p = hero(); if (p.x > 2.4) return F.set(2.1, 1.45, 3.55); if (p.z < 5.6) return F.set(1.55, 1.45, Math.max(7, p.z + 1.6)); return sits || cast?.list[0]?.here ? K.head((sits || cast.list[0]).id) : F.set(-0.3, 1.4, 9); },
  };

  // ---- which of them it is tonight: by what lies broken at home, how often it has happened and how the hero has behaved
  function choose() {
    if (!rec.count) return 'first'; const b = rec.broke || [], h = game.after.state.held, has = f => b.some(f), last = D.clock - (rec.at ?? -1e9);
    const fits = { ward: rec.from === 'ward' || (game.after.state.trips || []).slice(-3, -1).some(q => q.to === 'ward' && D.clock - q.at < SOON) && game.harm.of('ward').total > 0, again: rec.count > 1 && last < SOON, telly: has(e => e.startsWith('telly')), fridge: has(e => e.startsWith('fridge')) || b.filter(e => /^(kettle|cooker|sink|diningtable|oven|worktop)/.test(e)).length > 1, tidy: (h?.helps || 0) > 0 || (game.after.state.last?.tidied || 0) > (game.after.state.last?.left || 0), both: rec.count > 2, quiet: true };
    const l = FETCHED.filter(k => fits[k]); if (rec.tone.first === 'silent' && !rec.used.quiet && !fits.ward && !fits.again) return 'quiet'; return l.find(k => !rec.used[k]) || l.sort((x, y) => rec.used[x] - rec.used[y])[0];
  }
  async function begin(s) {
    const c = SCENES[s], f = family(); if (rec.scene !== s) rec.mark = null; rec.scene = s; rec.mark ||= 'start'; if (f && at() === 'home') { for (const n of f.list) { n.job = null; n.bend = 0; n.stare = 0; } f.quiet = true; } game.episode.auto = false; const here = stage;
    const ok = await K.play([{ id: s, ...c }], rec); if (!ok || stage !== here) return; delete rec.scene; delete rec.mark; rec.used[s] = Math.max(1, D.clock); since = t;
    if (c.at === 'station') return depart(s); if (s === 'collect') return home(); if (c.at === 'ward') rec.joan = JOAN[s]; if (f && at() === 'home') { f.quiet = false; for (const n of f.list) { rest(n); n.next = t + 8; } } K.gate(); K.save(); K.resume(); if (c.at === 'unit') { folk().quiet = false; opener?.(); opener = null; }
  }
  // home, straight into one's own bed; it is morning when the eyes open
  async function depart(s) { rec.count = (rec.count || 0) + 1; rec.at = D.clock; rec.scene = s === 'first' ? 'up_first' : s === 'again' ? 'up_down' : MORNINGS.filter(m => m !== rec.woke)[rec.count % 2]; rec.woke = rec.scene; rec.mark = 'start'; K.wear('casual'); K.save(); player.hold = true; const ok = await game.go('home', 'bed'); if (ok === false) { K.riding(false); drive?.dispose(); drive = null; delete rec.scene; K.gate(); } }

  async function home() { rec.scene = 'up_home'; rec.mark = 'start'; opener?.(); opener = null; K.wear('casual'); K.save(); player.hold = true; const ok = await game.go('home', 'bed'); K.riding(false); if (ok === false) { delete rec.scene; ops.lids([1, 0.8]); K.gate(); } }
  // nobody leaves in pyjamas: at the garden gate or the front door, or on Thursday morning when the talk about it has settled
  const clothing = () => { const thursday = !!story().walks?.done?.call, since = D.clock - (story().walks?.at || 0); if (far(hero(), -5.2, 11.4) < 2.9) return true; if (!thursday || since < 5) return false; return room() === 'hall' && far(hero(), -0.3, -11.2) < 2.6 || since > 38 && K.home().comes('mum'); };
  const call = s => new Promise(res => { opener = res; want = s; }); game.after.fetch = () => call(true); game.after.collect = () => call('collect');
  // one evening Mum, one evening Dad; each of them once
  game.after.visit = async ({ day }) => { const s = day === 1 ? 'visit_mum' : day === 2 ? 'visit_dad' : null; if (s && !rec.used[s]) await call(s); };
  game.on('after', e => { if (e.what === 'day' && e.phase === 'morning' && cast && at() === 'unit') { for (const n of cast.list) cast.show(n, false); } if (e.what === 'unit' && e.phase === 'start') { delete rec.scene; delete rec.mark; if (story().own) K.wear('casual'); } if (e.phase !== 'start' || e.what !== 'ward' && e.what !== 'station') return; rec.from = e.place; rec.broke = (stage?.twin.sim.list() || []).filter(q => q.step > 1).map(q => q.id); if (e.what === 'ward') { rec.backs = (rec.backs || 0) + 1; rec.scene = 'back' + Math.min(4, rec.backs); rec.mark = 'start'; K.wear('patient'); } });
  const api = {
    SCENES, rec, DO, CHECK, TARGET, PLACES, ENTER, choose, holds: k => k === 'painted' ? game.after.painted > 0 : undefined, get drive() { return drive; }, get cast() { return cast; }, get crew() { return folk() ? crew : null; }, bodies: () => cast?.bodies() || [],
    // a scene that starts with shut eyes in this place: its people have to be there before the picture opens
    wakes: s => !!SCENES[rec.scene]?.wakes && SCENES[rec.scene].at === s.place.id,
    enter(s) { stage = s; ready = false; since = t; const h = game.after.state.held; if (s.place.id === 'station' && h) h.asked = SCENES[rec.scene]?.at === 'station'; },
    begin() { if (ready || !stage || at() === 'home' && !family() || folk() === undefined || folk() === null && (at() === 'station' || at() === 'unit')) return; ready = true; since = t; if (rec.scene && SCENES[rec.scene]?.at === at()) begin(rec.scene); else if (rec.scene && !SCENES[rec.scene].wakes) { delete rec.scene; delete rec.mark; } },
    leave() { K.riding(false); if (stage) { cast?.dispose(); scrap(pile); scrap(paper); } cast = pile = paper = sits = stage = opener = null; want = ready = false; arms = held = tape = 0; },
    // the picture of the next place is in front by now
    arrived() { drive?.dispose(); drive = null; },
    update(dt) {
      t += dt; if (!stage) return; cast?.update(dt); pose(dt); if (!ready || (tick += dt) < 0.3) return; tick = 0; if (!calm()) return;
      if (want && folk()) { const s = want; want = false; begin(s === true ? choose() : s); return; }
      if (at() === 'home' && !story().own && K.home().rec.done.walk && family()?.of('mum').here && t - since > 7 && D.clock - (K.home().rec.at || 0) > 9 && K.home().quietNow !== false && clothing()) { begin('clothes'); return; }
      if (at() === 'ward' && rec.joan && !game.after.crowd?.busy) { const j = who('visitor'); if (j && far(hero(), j.def.x, j.def.z) < 2.3 && player.speed < 1) { const id = rec.joan; delete rec.joan; j.stare = 6; K.fetch([id]).then(() => ops.say(id, { view: false })); } }
    },
  };
  return api;
}
