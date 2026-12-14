import * as T from '../gms/lib/three/0.180.0/three.module.min.js';
import { city } from './city.js';
import { neon } from './neon.js';
import { traffic } from './traffic.js';
import { lanterns } from './lanterns.js';
import { train } from './train.js';

export async function create(root, fail) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(60,1,10,4000);
  const renderer = new T.WebGLRenderer({ antialias:true, powerPreference:'low-power' });
  const canvas = renderer.domElement;
  const events = new AbortController();
  const listen = (el,type,fn) => el.addEventListener(type,fn,{signal:events.signal});
  listen(canvas,'webglcontextlost',fail);
  const inspect = (object,title,description) => { object.userData.entry = {title,description}; };
  const buildings = await city(T,scene,inspect);
  const festival = lanterns(T,scene,inspect);
  const flights = traffic(T,scene,inspect);
  const express = train(T,scene,inspect);
  const signs = neon(T,scene,inspect);
  const panel = root.querySelector('aside');
  const close = () => { panel.hidden = true; };
  panel.querySelector('button').onclick = close;
  const ray = new T.Raycaster();
  function select(event) {
    const bounds = canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(
      (event.clientX-bounds.left)/bounds.width*2-1,
      1-(event.clientY-bounds.top)/bounds.height*2
    ), camera);
    for (const hit of ray.intersectObjects(scene.children,true)) {
      let entry, visible = true;
      for (let o=hit.object; o; o=o.parent) {
        if (!o.visible) visible = false;
        entry ||= o.userData.entry;
      }
      if (!entry || !visible) continue;
      if (!panel.hidden && panel.querySelector('h2').textContent === entry.title) return close();
      panel.querySelector('h2').textContent = entry.title;
      panel.querySelector('p').textContent = entry.description;
      panel.hidden = false;
      return;
    }
  }

  let width,height,center;
  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h) return;
    const ratio = w/h;
    width = T.MathUtils.clamp(1185*ratio,626,1360);
    height = Math.min(1260,width/ratio);
    center = Math.min(592.5,510+Math.max(0,height-760)*.25) - Math.max(0,height-1185)*.45;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2100000/(w*h))));
    renderer.setSize(w,h,false);
    camera.aspect = ratio;
    camera.fov = T.MathUtils.radToDeg(2*Math.atan(height/1740));
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  const keys = new Set();
  let pointer, running = false;
  function release() { keys.clear(); pointer = null; }
  listen(window,'blur',release);
  listen(window,'keydown',e => {
    if (!running || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') close();
    if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      keys.add(e.key);
    }
  });
  listen(window,'keyup',e => keys.delete(e.key));
  listen(canvas,'pointerdown',e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointer = {id:e.pointerId, x:e.clientX,y:e.clientY, start:performance.now(), dx:0,dy:0};
  });
  listen(canvas,'pointermove',e => {
    if (pointer?.id !== e.pointerId) return;
    pointer.dx = e.clientX-pointer.x;
    pointer.dy = e.clientY-pointer.y;
  });
  listen(canvas,'pointerup',e => {
    if (pointer?.id !== e.pointerId) return;
    if (performance.now()-pointer.start<350 && Math.hypot(pointer.dx,pointer.dy)<8) select(e);
    pointer = null;
  });
  listen(canvas,'lostpointercapture',release);
  let x=0,y=0,seconds=0,last,frame;
  const limit = v => T.MathUtils.clamp(v,-1,1);
  function draw(now) {
    const dt = Math.min(.5,Math.max(0,(now-last)/1000));
    last = now;
    seconds += dt;
    let dx = keys.has('ArrowRight') - keys.has('ArrowLeft');
    let dy = keys.has('ArrowDown') - keys.has('ArrowUp');
    if (pointer && (now-pointer.start>180 || Math.hypot(pointer.dx,pointer.dy)>8)) {
      const bounds = canvas.getBoundingClientRect();
      const dragging = Math.hypot(pointer.dx,pointer.dy)>8;
      dx = dragging ? -pointer.dx/85 : (pointer.x-bounds.left)/bounds.width*2-1;
      dy = dragging ? -pointer.dy/85 : (pointer.y-bounds.top)/bounds.height*2-1;
    }
    const ease = 1-Math.exp(-dt*(pointer||keys.size?3.5:1.55));
    x += (limit(dx)-x)*ease;
    y += (limit(dy)-y)*ease;
    camera.position.set(19*x+Math.sin(seconds*.38)*1.6,-13*y+Math.sin(seconds*.57),0);
    // Off-axis frustum keeps the vertical lines of the towers parallel.
    camera.setViewOffset(width,height,83*x,center-592.5+92*y,width,height);
    buildings(seconds);
    flights(seconds);
    festival(seconds);
    express(seconds);
    signs(seconds,width,height,center);
    renderer.render(scene,camera);
    frame = requestAnimationFrame(draw);
  }
  function setActive(active) {
    if (active === running) return;
    running = active;
    if (!active) {
      cancelAnimationFrame(frame);
      release();
      close();
      return;
    }
    resize();
    last = performance.now();
    draw(last);
    root.prepend(canvas);
  }
  return {setActive,stop() {
    setActive(false);
    events.abort();
    observer.disconnect();
    canvas.remove();
    renderer.dispose();
  }};
}
