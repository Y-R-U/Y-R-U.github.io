// ?shot=name — staged views for screenshots. setup() may place the player, run the sim forward and fix the camera.
const IDLE = { mx: 0, mz: 0, aimX: 0, aimZ: 0 };
const at = (x, z, yaw = 0, o = {}) => ({ sim, R }) => { const p = sim.state.player; p.x = p.px = x; p.z = p.pz = z; p.yaw = yaw; R.cam.x = x; R.cam.z = z - 0.9; sim.state.time = 40; if (o.fix) R.fix(o.fix); };
export const SHOTS = {
  anchor: { stage: 0, setup: at(1.8, 6.2, 0.4) },
  street: { stage: 3, setup: at(17, 7.4, 0.7) },
  super: { stage: 3, setup: at(-19, 12.6, 0.3) },
  flats: { stage: 5, setup: at(41, 7, 0) },
  lane: { stage: 5, setup: at(-10, -23, 0.5) },
  west: { stage: 5, setup: at(-47, 7, 0) },
  garden: { stage: 5, setup: at(1, 25, 0.3) },
  border: { stage: 2, setup: at(-14, 6, -1.2) },
  murk: { stage: 0, setup: at(-21.5, 12.8, -1.2) },
  murk2: { stage: 0, setup: at(22, 12.6, 1) },
  edge: { stage: 1, setup: at(54, 8, 1) },
  all: { stage: 6, setup: at(0, 8, 0, { fix: { x: 0, z: 2, zoom: 1.7 } }) },
  // Frozen part-way through the moment: ?shot=expand&at=1.4
  expand: { stage: 1, setup(c) { at(1.8, 6.2, 0.4)(c); const t = +(new URLSearchParams(location.search).get('at') || 1.5); c.sim.step({ ...IDLE, expand: true }); for (let i = 0; i < t * 60; i++) c.sim.step(IDLE); c.sim.drainEvents(); c.game.paused = true; } },
};
