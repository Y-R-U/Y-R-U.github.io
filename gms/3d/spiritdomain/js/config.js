// The whole look hangs on these numbers. Pitch is a 3-4-5 triangle, so one texel on the ground, on a wall and across the
// screen are all exact fractions of a metre and 16 px/m art lands 1:1 on the low-res target.
export const SIN_P = 0.8, COS_P = 0.6;
export const TPM = 16;                       // texels per metre across the screen
export const PX = 1 / TPM;                   // metres per texel: x axis
export const PY = 1 / (TPM * COS_P);         //                   up a wall
export const PZ = 1 / (TPM * SIN_P);         //                   along the ground, down-screen
export const CELL_X = 2, CELL_Z = 2.5, STOREY = 10 / 3;   // one 32x32 px tile each

export const STEP = 1 / 60;

export const QUALITY = {
  high: { shadow: 1024, ao: 1, ssr: 1, bloom: 3, grid: 4, ash: 420, motes: 90, texelScale: 1, debris: 600 },
  med:  { shadow: 768,  ao: 1, ssr: 0, bloom: 2, grid: 3, ash: 240, motes: 50, texelScale: 1, debris: 420 },
  low:  { shadow: 0,    ao: 0, ssr: 0, bloom: 1, grid: 2, ash: 110, motes: 20, texelScale: 1.25, debris: 240 },
};
export const ZOOM_MAX = 1.75;                // furthest pull-out the render target is allocated for

export const PLAYER = { r: 0.42, speed: 6.2, accel: 46, dashSpeed: 17, dashTime: 0.2, dashCool: 0.55, slashTime: 0.34, auraR: 5 };

export const FLAG = { LIT: 1.0, ACTOR: 0.8, WET: 0.55, UNLIT: 0.3 };  // g-buffer normal.a
