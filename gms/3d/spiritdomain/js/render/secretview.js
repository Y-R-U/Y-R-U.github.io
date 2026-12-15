import { ensure } from './gear.js';
import { SECRET_MODELS, PET_MODELS } from './secretmodels.js';
import { SECRETS } from '../data/secrets.js';
import { PETS } from '../data/pets.js';

// Secrets on the street, the Sanctum's two, and the companion. No markers: an object only ever catches the light the
// way an ordinary one might. The reveal is a shimmer of pixels, a flash, and the thing dissolving into your keeping.
const PROP = { slots: { p: { at: [0, 0, 0] } }, animate(J, s) { J.p.ry = s.ry || 0; J.p.y = s.lift || 0; } };
const SANCT = SECRETS.filter((s) => s.where === 'sanctum');
const SCALE = { d1demand: 1.2, d5board: 1.25, d8bell: 1.1, d10chair: 1.05 };
export function createSecretView({ actors, fx, lights, zone, sanctum }) {
  let sim = null, found = () => [], shown = new Map(), pet = null, petId = '';
  const fade = new Map();
  const make = (id) => { const a = actors.spawn({ rig: PROP, parts: { p: ensure(actors, 'secret.' + id, SECRET_MODELS[id]) }, scale: SCALE[id] || 1 }); a.hide(); return a; };
  const get = (id) => { let a = shown.get(id); if (!a) shown.set(id, (a = make(id))); return a; };
  const st = { x: 0, z: 0, y: 0, yaw: 0, ry: 0, time: 0, tilt: 0.5, smooth: true, flash: 0, lift: 0 };
  const shimmer = (x, z, big) => {
    fx.burst({ x, z, y: 0.4, n: big ? 70 : 30, color: 'fff4c0', speed: 1.4, up: 3.6, size: 2, life: 1.4, grav: -1.4, e: 1 });
    fx.burst({ x, z, y: 0.2, n: big ? 36 : 14, color: 'c8a0ff', speed: 3, up: 1.6, size: 2, life: 1, grav: 0.4, e: 1 });
    fx.burst({ x, z, y: 1.2, n: big ? 24 : 8, color: 'ffffff', speed: 0.6, up: 5, size: 1, life: 1.8, grav: -2, e: 1 });
    lights.flash({ x, z, r: 8, color: 'ffe8a0', i: 3.2, life: 1.4 });
  };
  const at = (id) => sim?.state.secrets?.find((s) => s.id === id);
  return {
    setSim(n) { sim = n; for (const a of shown.values()) a.hide(); fade.clear(); },
    setFound(f) { found = f; },
    // Sanctum secrets in world space, for the click test in main.js.
    sanctumSpots() { const have = found(); return SANCT.filter((s) => !have.includes(s.id)).map((s) => ({ id: s.id, x: zone.anchor.x + s.at[0], z: zone.anchor.z + s.at[1] })); },
    onEvent(e) {
      if (e.t === 'secret' || e.t === 'sanctumSecret') { shimmer(e.x, e.z, true); if (!e.boss) fade.set(e.id, 0); }
      else if (e.t === 'secretWon') shimmer(e.x, e.z, true);
      else if (e.t === 'secretNo') fx.burst({ x: e.x, z: e.z, y: 0.4, n: 6, color: '8c8898', speed: 0.8, up: 1, size: 1, life: 0.5, grav: 2 });
      else if (e.t === 'petAct') fx.burst({ x: e.x, z: e.z, y: 1, n: 5, color: PETS[sim?.state.pet?.id]?.color || 'ffffff', speed: 1, up: 1.2, size: 1, life: 0.4, grav: 1, e: 1 });
      else if (e.t === 'sniff' && e.k > 0.5) fx.burst({ x: e.x, z: e.z, y: 0.6, n: 2, color: 'e8e0d0', speed: 0.5, up: 0.8, size: 1, life: 0.5, grav: -0.5 });
    },
    update(dt, time) {
      if (!sim) return; const S = sim.state, list = S.secrets || [];
      for (const s of list) {
        const a = get(s.id); let k = fade.get(s.id);
        if (s.done && k === undefined) { a.hide(); continue; }
        if (k !== undefined) { k += dt; fade.set(s.id, k); if (k > 1.4) { fade.delete(s.id); a.hide(); continue; } }
        // A rare glint, staggered per object, so a sharp eye notices without a marker.
        const g = (time + s.x * 0.37 + s.z * 0.11) % 9;
        st.x = s.x; st.z = s.z; st.ry = s.rot; st.time = time; st.flash = k !== undefined ? Math.max(0, 1 - k) : g < 0.25 ? 0.18 * Math.sin(g / 0.25 * Math.PI) : 0; st.lift = k !== undefined ? k * 6 : 0;
        a.dissolve = k !== undefined ? Math.min(1, k / 1.3) : 0; a.pose(st);
      }
      const inS = sanctum.on, have = inS ? found() : [];
      for (const s of SANCT) {
        const a = get(s.id); let k = fade.get(s.id);
        if (!inS || (have.includes(s.id) && k === undefined)) { a.hide(); continue; }
        if (k !== undefined) { k += dt; fade.set(s.id, k); if (k > 1.4) { fade.delete(s.id); a.hide(); continue; } }
        st.x = zone.anchor.x + s.at[0]; st.z = zone.anchor.z + s.at[1]; st.ry = 0; st.time = time; st.flash = k !== undefined ? Math.max(0, 1 - k) : 0; st.lift = 0;
        a.dissolve = k !== undefined ? Math.min(1, k / 1.3) : 0; a.pose(st);
      }
      const q = S.pet;
      if (!q || S.over === 'dead') { pet?.hide(); return; }
      if (q.id !== petId) { pet?.remove(); petId = q.id; pet = actors.spawn({ rig: PROP, parts: { p: ensure(actors, 'pet.' + q.id, PET_MODELS[q.id]) }, scale: 1.35 }); }
      const hop = !PETS[q.id].fly && q.moving ? Math.abs(Math.sin(time * 14)) * 1.5 : 0;
      st.x = q.x; st.z = q.z; st.ry = 0; st.yaw = q.yaw; st.lift = q.y * 16 + hop; st.time = time; st.flash = q.k && q.t - q.k < 0.15 ? 0.5 : 0; pet.dissolve = 0;
      pet.pose(st); st.yaw = 0;
    },
    at,
  };
}
