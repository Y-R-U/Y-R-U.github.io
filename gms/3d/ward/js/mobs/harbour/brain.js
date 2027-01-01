// The Harbour Master is bolted to the pier. Every warning fixes its aim before impact.
export const HOME = { x: 0, z: -8.4 };
export const MASTER = { name:'The Harbour Master', radius:1.12, height:2.65 };
export const levelOf = wins => Math.min(34, 24 + 2 * wins);
const moves = {
  claw: { wind:1.35, recover:1.75, dmg:43, reach:3.5, push:1.1 },
  tide: { wind:1.55, recover:1.15, dmg:39, reach:27, width:1.15, push:1.5 },
  anchor: { wind:1.65, recover:1.55, dmg:51, reach:1.85, push:.5 },
};
const { hypot, atan2, sin, cos } = Math;
export function createBrain(hooks) {
  const b = { ...HOME, def:MASTER, y:0, yaw:0, level:24, up:false, state:'court', phase:'', u:0, t:0,
    max:2400, dignity:2400, get hp() { return this.dignity / this.max; }, marks:[], furious:false };
  let duration = 1, turn = 0, away = false;
  const tell = (type, data={}) => hooks.onEvent({type,...data});
  const line = (when,text) => tell('line',{when,text,index:0});
  function enter(state, time=1) {
    b.state = state; b.t = b.u = 0; duration = time;
    b.phase = ['wind','strike','recover'].includes(state) ? state : '';
  }
  function reset() {
    b.up = b.furious = false; b.dignity = b.max; b.attack = null; b.name = ''; b.yaw = turn = 0;
    b.marks.length = 0; enter(away ? 'fled' : 'court');
  }
  function stay(here,level) {
    if (b.up || b.state === 'bare') return;
    if (away === !here && level === b.level) return;
    away = !here; b.level = level; b.max = Math.round(2400 * (1 + (level - 24) * .07)); reset();
  }
  function begin(p) {
    if (b.state !== 'court') return false;
    b.up = true; b.yaw = atan2(p.x - b.x,p.z - b.z); enter('rise',2.3);
    tell('wake'); line('wake','Late again. I’ll dock you a minute.'); return true;
  }
  function wind(p) {
    const d = hypot(p.x-b.x,p.z-b.z);
    b.name = turn++ % 2 ? (d < 3.4 ? 'claw' : 'anchor') : 'tide';
    b.attack = moves[b.name]; b.marks.length = 0;
    if (b.name === 'anchor') {
      b.marks.push({x:p.x,z:p.z});
      if (b.furious) for (const i of [-1,1]) b.marks.push({x:p.x+3.1*i*cos(b.yaw),z:p.z-3.1*i*sin(b.yaw)});
    }
    enter('wind',b.attack.wind * (b.furious ? .82 : 1)); tell('wind',{name:b.name,seconds:duration,
      warning:b.name==='claw'?'Claws · Back away':b.name==='tide'?'Tide · Step sideways':'Anchors · Keep moving'});
  }
  function impact(p) {
    const a = b.attack, dx = p.x-b.x, dz = p.z-b.z, d = hypot(dx,dz) || .01;
    const along = dx*sin(b.yaw)+dz*cos(b.yaw);
    const hit = b.name === 'claw' ? d < a.reach :
      b.name === 'anchor' ? b.marks.some(m=>hypot(m.x-p.x,m.z-p.z)<a.reach) :
      along >= 0 && along < a.reach && Math.abs(dx*cos(b.yaw)-dz*sin(b.yaw)) < a.width;
    enter('strike',.32); tell('strike',{name:b.name});
    if (p.safe) return;
    if (!hit) return tell('dodge');
    hooks.onAttackPlayer({amount:a.dmg*(1+.035*(b.level-24)),dir:{x:dx/d,z:dz/d},push:a.push});
  }
  function giveUp() { if (b.up) { reset(); tell('sleep'); } }
  function update(dt,p) {
    if (!b.up && b.state !== 'bare') return;
    b.t += dt; b.u = Math.min(1,b.t/duration);
    if (b.state === 'rise' || b.state === 'recover') {
      const a = atan2(p.x-b.x,p.z-b.z) - b.yaw;
      b.yaw += atan2(sin(a),cos(a)) * (1-Math.exp(-dt*6));
    }
    if (b.u < 1) return;
    if (b.state === 'bare') { enter('fled'); tell('fled',HOME); return; }
    if (b.state === 'wind') return impact(p);
    if (b.state === 'strike') { enter('recover',b.attack.recover); tell('recover'); return; }
    if (!b.furious && b.hp <= .5) {
      b.furious = true; enter('rise',1.8); line('half','All hands! Both of them!'); return;
    }
    wind(p);
  }
  function hit(amount) {
    if (!b.up) return {};
    const soft = b.state === 'recover';
    b.dignity = Math.max(0,b.dignity - amount * (soft ? 1.65 : .86));
    tell('chip');
    if (b.dignity > 0) return {lost:soft};
    b.up = false; away = true; enter('bare',1.8);
    tell('bare',HOME); line('lost','Clocking off. You take the next shift.');
    return {beaten:true};
  }
  return { b, reset, stay, begin, giveUp, update, hit };
}
