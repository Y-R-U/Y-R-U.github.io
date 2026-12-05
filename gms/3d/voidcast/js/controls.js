// controls.js — every input becomes a SCREEN-space vector (sx right, sy down),
// then toWorld maps it onto the ground through the fixed camera yaw.
//   touch / pen : relative drag joystick anywhere on screen (mobile)
//   mouse       : the hole steers toward the pointer, hover or drag
//   keyboard    : arrows / WASD, screen-relative, diagonals normalised

import { CAM } from './config.js';
import { clamp } from './utils.js';

const KEYMAP = {
  ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd',
  ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r',
};
const KEYMAP_CHAR = { w: 'u', s: 'd', a: 'l', d: 'r' };

export class Controls {
  constructor(el, stickEl) {
    this.el = el;
    this.stick = stickEl || null;
    this.active = false;
    this.originX = 0; this.originY = 0;
    this.curX = 0; this.curY = 0;
    this.dx = 0; this.dz = 0;       // touch joystick, screen space, length <= 1
    this.keys = new Set();
    this.enabled = true;
    this.pointerId = null;
    this.MAX = 74;                   // px of drag for full tilt
    this.anchor = null;              // () => { x, y, r } hole on screen, set by main.js
    this.mouse = { on: false, x: 0, y: 0, quietX: 0, quietY: 0, quiet: false };
    this.MOUSE_RAMP = 140;           // px beyond the deadzone for full speed
    this._bind();
  }

  _bind() {
    const el = this.el;
    const m = this.mouse;
    const down = (e) => {
      if (e.pointerType === 'mouse') { this._mouseAt(e); return; }
      if (!this.enabled) return;
      if (e.target.closest && e.target.closest('.no-drag')) return;
      this.pointerId = e.pointerId;
      this.active = true;
      this.originX = this.curX = e.clientX;
      this.originY = this.curY = e.clientY;
      this._showStick(true);
      el.setPointerCapture && el.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (e.pointerType === 'mouse') { this._mouseAt(e); return; }
      if (!this.active || e.pointerId !== this.pointerId) return;
      this.curX = e.clientX; this.curY = e.clientY;
      this._compute();
      e.preventDefault();
    };
    const up = (e) => {
      if (e.pointerId !== this.pointerId) return;
      this.active = false;
      this.dx = this.dz = 0;
      this._showStick(false);
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    document.addEventListener('mouseleave', () => { m.on = false; });
    document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') m.on = false; });

    // no zoom in this game: the wheel / two-finger scroll must not scroll or pinch the page
    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey || !(e.target.closest && e.target.closest('.pbody, .modal-in'))) e.preventDefault();
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = KEYMAP[e.code] || KEYMAP_CHAR[(e.key || '').toLowerCase()];
      if (!k) return;
      e.preventDefault();
      this.keys.add(k);
      // a key takes over from a parked mouse until the mouse actually moves again
      m.quiet = true; m.quietX = m.x; m.quietY = m.y;
    });
    window.addEventListener('keyup', (e) => {
      const k = KEYMAP[e.code] || KEYMAP_CHAR[(e.key || '').toLowerCase()];
      if (k) this.keys.delete(k);
    });
    window.addEventListener('blur', () => { this.keys.clear(); m.on = false; this.active = false; this.dx = this.dz = 0; this._showStick(false); });
  }

  _mouseAt(e) {
    const m = this.mouse;
    m.x = e.clientX; m.y = e.clientY; m.on = true;
    if (m.quiet && Math.hypot(m.x - m.quietX, m.y - m.quietY) > 6) m.quiet = false;
  }

  _compute() {
    let vx = this.curX - this.originX;
    let vy = this.curY - this.originY;
    const len = Math.hypot(vx, vy);
    if (len > this.MAX) {
      // drag beyond the ring: pull the origin along so it never feels stuck
      const k = (len - this.MAX) / len;
      this.originX += vx * k; this.originY += vy * k;
      vx *= this.MAX / len; vy *= this.MAX / len;
    }
    this.dx = vx / this.MAX;
    this.dz = vy / this.MAX;
    this._drawStick(vx, vy);
  }

  _showStick(on) {
    if (!this.stick) return;
    this.stick.style.display = on ? 'block' : 'none';
    if (on) {
      this.stick.style.left = this.originX + 'px';
      this.stick.style.top = this.originY + 'px';
      this._drawStick(0, 0);
    }
  }

  _drawStick(vx, vy) {
    if (!this.stick || this.stick.style.display === 'none') return;
    this.stick.style.left = this.originX + 'px';
    this.stick.style.top = this.originY + 'px';
    const nub = this.stick.firstElementChild;
    if (nub) nub.style.transform = `translate(-50%,-50%) translate(${vx}px,${vy}px)`;
  }

  /** screen-space steering vector before the camera mapping */
  screen() {
    const keyed = this.keys.size;
    if (keyed) {
      const kx = (this.keys.has('r') ? 1 : 0) - (this.keys.has('l') ? 1 : 0);
      const ky = (this.keys.has('d') ? 1 : 0) - (this.keys.has('u') ? 1 : 0);
      if (kx || ky) { const l = Math.hypot(kx, ky); return { x: kx / l, y: ky / l }; }
    }
    if (this.active) return { x: this.dx, y: this.dz };
    const m = this.mouse;
    if (m.on && !m.quiet && this.enabled && this.anchor) {
      const a = this.anchor();
      if (a) {
        const vx = m.x - a.x, vy = m.y - a.y;
        const d = Math.hypot(vx, vy);
        const dead = 10 + a.r * 0.35;
        if (d > dead) {
          const mag = clamp((d - dead) / this.MOUSE_RAMP, 0, 1);
          return { x: (vx / d) * mag, y: (vy / d) * mag };
        }
      }
    }
    return { x: 0, y: 0 };
  }

  /**
   * Screen right/down onto the ground. The camera sits behind the target along
   * -(sin YAW, cos YAW), so screen-up is +(sin, cos) and screen-right is
   * (-cos, sin) in (x, z).
   */
  toWorld(sx, sy) {
    const c = Math.cos(CAM.YAW), s = Math.sin(CAM.YAW);
    return { x: -sx * c - sy * s, z: sx * s - sy * c };
  }

  /** world-space direction, length <= 1 */
  read() {
    const v = this.screen();
    const l = Math.hypot(v.x, v.y);
    if (l < 0.06) return { x: 0, z: 0, mag: 0 };
    const w = this.toWorld(v.x, v.y);
    const mag = clamp(l, 0, 1);
    const wl = Math.hypot(w.x, w.z) || 1;
    return { x: (w.x / wl) * mag, z: (w.z / wl) * mag, mag };
  }

  reset() {
    this.active = false; this.dx = this.dz = 0; this.keys.clear(); this._showStick(false);
    const m = this.mouse; m.quiet = true; m.quietX = m.x; m.quietY = m.y;
  }
}
