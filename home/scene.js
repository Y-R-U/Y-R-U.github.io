import * as T from '../gms/lib/three/0.180.0/three.module.min.js';
import { city } from './city.js?v=2';
import { neon } from './neon.js';
import { traffic } from './traffic.js?v=2';
import { lanterns } from './lanterns.js';
import { train } from './train.js';

export async function create(root, fail, music) {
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
  const enter = document.createElement('button');
  const exit = document.createElement('button');
  const flare = document.createElement('div');
  flare.className = 'arrival';
  enter.className = 'enter';
  exit.className = 'exit';
  enter.textContent = 'ENTER  ↗';
  exit.textContent = '↙  EXIT';
  enter.hidden = exit.hidden = true;
  panel.append(enter);
  root.append(flare,exit);
  let dining, loading, progress = 0, direction = 0, yaw = 0, pitch = 0;
  let lookX = 0, lookY = 0, cityDpr;
  function prepare() {
    loading ||= import('./dining.js?v=2').then(({restaurant}) => {
      if (!events.signal.aborted) dining = restaurant(T,renderer,buildings.map,flights.liner);
    }).catch(error => {
      loading = null;
      console.warn('Restaurant unavailable',error);
    });
    return loading;
  }
  enter.onclick = async () => {
    enter.disabled = true;
    enter.textContent = 'OPENING…';
    await prepare();
    enter.disabled = false;
    enter.textContent = dining ? 'ENTER  ↗' : 'RETRY';
    if (!running || panel.hidden || enter.hidden || !dining) return;
    close();
    release();
    direction = 1;
    exit.hidden = false;
  };
  function leave() {
    if (!direction && !progress) return;
    close();
    direction = -1;
    exit.hidden = true;
    release();
    music.setDining(false);
  }
  exit.onclick = leave;
  const ray = new T.Raycaster();
  const guide = panel.querySelector('small');
  const cityLabel = guide.textContent;
  function show(entry) {
    if (!entry || (!panel.hidden && panel.querySelector('h2').textContent === entry.title)) return close();
    guide.textContent = progress ? 'SKYLINE SUSHI / MENU' : cityLabel;
    panel.querySelector('h2').textContent = entry.title;
    panel.querySelector('p').textContent = entry.description;
    enter.hidden = entry !== signs.sign.userData.entry;
    if (!enter.hidden) prepare();
    panel.hidden = false;
  }
  function point(event) {
    const bounds = canvas.getBoundingClientRect();
    return new T.Vector2(
      (event.clientX-bounds.left)/bounds.width*2-1,
      1-(event.clientY-bounds.top)/bounds.height*2
    );
  }
  function select(event) {
    ray.setFromCamera(point(event),camera);
    for (const hit of ray.intersectObjects(scene.children,true)) {
      let entry, visible = true;
      for (let o=hit.object; o; o=o.parent) {
        if (!o.visible) visible = false;
        entry ||= o.userData.entry;
      }
      if (!entry || !visible) continue;
      show(entry);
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
    cityDpr = Math.min(devicePixelRatio,2,Math.sqrt(2100000/(w*h)));
    renderer.setPixelRatio(progress >= .48 ? Math.min(cityDpr,1.35) : cityDpr);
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
    if (e.key === 'Escape') panel.hidden ? leave() : close();
    if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      keys.add(e.key);
    }
  });
  listen(window,'keyup',e => keys.delete(e.key));
  listen(canvas,'pointerdown',e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    if (direction) return;
    pointer = {id:e.pointerId, x:e.clientX,y:e.clientY, start:performance.now(), dx:0,dy:0};
    // Pick on contact so a moving plate can't slip away before release.
    if (progress === 1) pointer.dish = dining.pick(ray,point(e));
  });
  listen(canvas,'pointermove',e => {
    if (pointer?.id !== e.pointerId) return;
    if (progress === 1 && !direction) {
      if (!pointer.dragged && Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<8) return;
      pointer.dragged = true;
      const speed = 2.2 / Math.min(root.clientWidth,root.clientHeight);
      lookX += (e.clientX-pointer.x)*speed;
      lookY = T.MathUtils.clamp(lookY+(e.clientY-pointer.y)*speed,-1.12,1.35);
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      return;
    }
    pointer.dx = e.clientX-pointer.x;
    pointer.dy = e.clientY-pointer.y;
  });
  listen(canvas,'pointerup',e => {
    if (pointer?.id !== e.pointerId) return;
    if (!direction && !pointer.dragged && performance.now()-pointer.start<350 && Math.hypot(pointer.dx,pointer.dy)<8) {
      if (progress === 1) show(pointer.dish);
      else select(e);
    }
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
    if (direction) {
      const previous = progress;
      progress = T.MathUtils.clamp(progress + direction*Math.min(dt,.09)/4.2,0,1);
      if ((previous < .48) !== (progress < .48)) {
        music.setDining(progress >= .48);
        resize();
      }
      flare.style.opacity = 1-T.MathUtils.smoothstep(Math.abs(progress-.48),.012,.11);
      if (!progress || progress === 1) {
        direction = 0;
        release();
        if (!progress) yaw = pitch = lookX = lookY = 0;
      }
    }
    if (progress === 1 && !direction) {
      lookX -= dx*dt*1.55;
      lookY = T.MathUtils.clamp(lookY-dy*dt*1.2,-1.12,1.35);
      yaw += (lookX-yaw)*(1-Math.exp(-dt*14));
      pitch += (lookY-pitch)*(1-Math.exp(-dt*14));
    }
    if (progress >= .48) {
      // The windows share city assets, but don't need the city simulation.
      dining.draw(seconds,(progress-.48)/.52,camera.aspect,yaw,pitch);
      frame = requestAnimationFrame(draw);
      return;
    }
    if (pointer && (now-pointer.start>180 || Math.hypot(pointer.dx,pointer.dy)>8)) {
      const bounds = canvas.getBoundingClientRect();
      const dragging = Math.hypot(pointer.dx,pointer.dy)>8;
      dx = dragging ? -pointer.dx/85 : (pointer.x-bounds.left)/bounds.width*2-1;
      dy = dragging ? -pointer.dy/85 : (pointer.y-bounds.top)/bounds.height*2-1;
    }
    const ease = 1-Math.exp(-dt*(pointer||keys.size?3.5:1.55));
    if (!progress) {
      x += (limit(dx)-x)*ease;
      y += (limit(dy)-y)*ease;
    }
    camera.position.set(19*x+Math.sin(seconds*.38)*1.6,-13*y+Math.sin(seconds*.57),0);
    // Off-axis frustum keeps the vertical lines of the towers parallel.
    camera.setViewOffset(width,height,83*x,center-592.5+92*y,width,height);
    buildings.update(seconds);
    flights.update(seconds);
    festival(seconds);
    express(seconds);
    signs.update(seconds,width,height,center);
    if (progress) {
      // Dolly into the lightbox in the city's off-axis projection.
      const sign = signs.sign;
      sign.visible = true;
      sign.material.opacity = Math.max(sign.material.opacity,T.MathUtils.smoothstep(progress,0,.09));
      const t = progress/.48;
      const ease = t*t*(3-2*t);
      const zoom = Math.exp(-3*t*t);
      const u = (sign.position.x-camera.position.x)*870/560;
      const v = (camera.position.y-sign.position.y)*870/560;
      camera.setViewOffset(width,height,
        T.MathUtils.lerp(83*x,u,ease)+width*(1-zoom)/2,
        T.MathUtils.lerp(center-592.5+92*y,v,ease)+height*(1-zoom)/2,
        width*zoom,height*zoom);
    }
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
    dining?.dispose();
    enter.remove();
    exit.remove();
    flare.remove();
    canvas.remove();
    renderer.dispose();
  }};
}
