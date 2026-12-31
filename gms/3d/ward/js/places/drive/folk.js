// Who sits in the car: Dad at the wheel, and the hero beside him as soon as one looks from outside.
import * as THREE from 'three';
import { audio } from '../../audio/index.js';
import { createDriveSound } from '../../world/sound.js';
import { ROUTES } from '../../world/routes.js';
import { now } from './now.js';
import { createWords } from './words.js';
import { FAMILY, belongings } from '../../people/family.js';
import { makePerson, heroNow } from '../../people/index.js';
import { attach } from '../../people/move/index.js';
import { measure } from '../../people/move/touch.js';
import { wornAsMade } from '../../people/lite.js';
import { seatPerson } from '../../world/driver.js';
import { createWalkers } from '../../world/walkers.js';
import { patch } from '../../world/shading.js';
import { DRIVER, EYE } from '../../world/car.js';
const CSS = `.driving #stick, .driving #hud :is(#bRun, #bSprint), .driving #hud #bUse, .driving #map, .driving #life { display: none; } .driving #hud #driveSkip { position: absolute; left: var(--l); top: var(--t); min-width: 76px; height: 44px; padding: 0 18px; border: 0; border-radius: 22px; font: inherit; font-size: 16px; font-weight: 650; color: #17383a; background: rgba(250, 254, 253, .86); box-shadow: 0 2px 10px rgba(16, 48, 50, .2); pointer-events: auto; }
.driveSaid { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(var(--b) + 14px); width: max-content; max-width: min(560px, calc(100vw - 28px)); padding: 10px 18px 12px; border-radius: 18px; background: rgba(12, 28, 32, .82); color: #fff; pointer-events: none; } .driveSaid[hidden] { display: none; } .driveSaid b { display: block; font-size: 13px; font-weight: 700; } .driveSaid p { margin: 0; font-size: 18px; line-height: 1.38; font-weight: 500; text-wrap: pretty; } @media (orientation: portrait) { .driveSaid { bottom: calc(var(--b) + 96px); } } @media (orientation: landscape) { .driveSaid { max-width: min(520px, calc(100vw - 260px)); } }`;
// where the ride ends
const home = () => globalThis.__ward.go('home', 'frontDoor');
export async function createFolk({ player, twin, quality, turn, prepare, labels, surface }) {
  const group = new THREE.Group(), { world } = now, { car, ride } = world, d = FAMILY.find(f => f.id === 'dad'); group.name = 'folk'; group.userData.dynamic = true; player.hold = true;
  const { person } = await makePerson('blend', { ...d.who, quality, turn }, false); await turn(true); await (await person.faced()).age(-d.young); await turn(true); await measure(person, turn); await turn(true); attach(person, { ground: () => 0, age: d.who.age }); const own = belongings('dad', person); wornAsMade(person); if (own.tub) own.tub.visible = false; if (own.roll) own.roll.visible = false; await turn(true);
  person.object.traverse(m => { if (m.isMesh) for (const x of [].concat(m.material)) patch(x, { key: 'car' }, 0.62); }); twin.paintPerson?.(person.object, true); group.add(person.object); const walkers = await createWalkers({ quality, turn, adopt: o => twin.paintPerson?.(o, true) }); group.add(walkers.group); await prepare(group); let warm = false;
  const dad = seatPerson(person, car, { hip: [DRIVER.x, 0.565, -0.27], drives: true }); dad.sit(); let me = null, body = null; const root = document.documentElement, style = document.createElement('style'), skip = document.createElement('button'); style.textContent = CSS; document.head.append(style); skip.id = 'driveSkip'; skip.type = 'button'; skip.textContent = 'Skip'; labels.append(skip); root.classList.add('driving'); let left = false; const leave = () => { if (left) return; left = true; skip.disabled = true; world.paused = true; words.dispose(); home(); }; skip.addEventListener('click', leave);
  const seat = new THREE.Vector3(), words = await createWords({ sex: heroNow().split(' ')[0], labels, dad: person, passenger: seat }), sound = createDriveSound({ ride, routes: ROUTES }); let quiet = false;
  const eye = new THREE.Vector3(), ahead = new THREE.Vector3();
  const sitHero = () => { const c = player.character; if (!c?.rig?.B || c === body) return; body = c; me = seatPerson(c, car, { hip: [EYE.x, 0.565, -0.36] }); me.sit(); };
  // nobody walks here: a finger anywhere turns the view, two change the distance outside
  const off = new AbortController(), f = new Map(), o = { signal: off.signal, capture: true }, spread = () => { const [a, b] = [...f.values()]; return Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); };
  document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !(e.target === surface || surface.contains(e.target))) return; e.stopPropagation(); f.set(e.pointerId, { x: e.clientX, y: e.clientY }); }, o);
  document.addEventListener('pointermove', e => { const p = f.get(e.pointerId); if (!p) return; e.stopPropagation(); const { rig } = globalThis.__ward, d = f.size === 2 && spread(), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (d) { if (rig.view === 'third') rig.zoomBy(-Math.log(spread() / d)); } else if (f.size === 1) rig.look(dx, dy, 1); }, o);
  for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, e => { if (f.delete(e.pointerId)) e.stopPropagation(); }, o);
  world.seek(0); world.paused = false;
  world.listeners.push((dt, camera) => {
    const third = world.seat.state.third; sitHero(); if (me) { me.person.object.visible = !!third; if (third) { me.person.update(dt, 0); me.place(); } }
    // he watches the road, looks into a bend first, and now and then across to whoever sits beside him
    if (!warm && group.parent) { warm = true; world.rear?.warm(walkers.group); }
    const t = ride.t, side = words.speaking && ride.v < 14 && t % 5 > 3.2 || t % 17 > 13.6 && ride.v < 12.5 && Math.abs(ride.bend) < 0.01 || ride.v < 0.2 && t % 6 > 3; if (side && !third) eye.copy(camera.position); else { car.body.localToWorld(ahead.set(DRIVER.x + Math.max(-9, Math.min(9, ride.bend * 260)), 1.05, 14)); eye.copy(ahead); } walkers.update(dt * world.rate, t, camera); person.look(eye); person.update(dt, 0); dad.place(ride.wheel); car.body.localToWorld(seat.set(EYE.x, EYE.y, EYE.z)); if (world.paused) return;
    // the hospital's own noises stay behind
    if (!quiet && dt > 0) { quiet = true; audio.leave(); }
    words.update(t); sound.update(dt, camera, !!third); if (ride.done && !words.left) leave();
  });
  return { group, dad: person, words, sound, walkers, update() {}, dispose() { off.abort(); player.hold = false; world.listeners.length = 0; world.paused = true; words.dispose(); sound.dispose(); walkers.dispose(); skip.remove(); style.remove(); root.classList.remove('driving'); own.dispose(); person.dispose?.(); group.removeFromParent(); } };
}
