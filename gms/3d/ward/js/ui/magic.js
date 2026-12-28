import { TUNE } from '../game/tuning.js';
import { cool, spell, spellTime, step, burn, TICK, far } from '../game/figures.js';

// Preview locked spells at their first usable level, using the same tuning as combat.
export const MAGIC = {
  spark_bolt: ['Lightning bolt','Fire a fast bolt at a creature ahead. It hits the first obstacle or enemy in its path.','Use quick repeat shots to finish a moving target.'],
  fireball: ['Fire blast','Launch a fireball that explodes on contact and leaves burning ground.','Aim at a group in a narrow doorway to keep enemies in the flames.'],
  flame_wave: ['Fire wave','Send a wave of flame along the ground in front of you. It can hit several creatures on its way.','Line up a group before casting.'],
  lantern_light: ['Light','Summon a floating light that follows you and illuminates dark places.','Use it to see your surroundings. It deals no damage.'],
  ice_shard: ['Ice bolt','Fire a shard of ice at a creature ahead. It hits the first creature or obstacle in its path.','Use against creatures weak to frost, especially rats.'],
  frost_ring: ['Area slow','Send a ring of frost out from your feet. Nearby creatures take damage and move more slowly.','Cast when surrounded, then step through the gap. Bosses resist some of the slow.'],
  freeze: ['Freeze','Trap a creature in ice at the targeted spot and interrupt its attack.','Stop a charge or make time to heal. Some enemies resist the hold.'],
  arc_slash: ['Sweeping strike','Sweep a blade through the area just ahead of you, damaging nearby creatures together.','Turn towards a group and cast at close range.'],
  ground_slam: ['Knockback','Strike the ground just ahead of your feet. The shock pushes nearby creatures away and damages them.','Use it to clear a path when cornered.'],
  bubble_shield: ['Shield','Wrap yourself in a bubble that absorbs incoming damage. It breaks when its protection runs out or the timer ends.','Cast just before a heavy attack. A new shield replaces the old one.'],
  thorn_wall: ['Barrier','Raise a temporary hedge in front of you. Thorns repeatedly damage creatures touching the hedge.','Block a doorway or separate attackers while you recover.'],
  heal_swirl: ['Heal','Restore missing health and reduce the time venom remains in your body.','Use after taking a hit. Healing cannot take you above maximum health.'],
  mend_object: ['Repair','Repair a damaged object near the spot you target. Each cast repairs one object.','Face a broken object nearby. This restores the object, not your health.'],
  vine_pull: ['Pull','A vine catches a creature at the targeted spot, deals damage and pulls it inward.','Use it to bring an enemy closer for a melee attack.'],
  blink_step: ['Teleport','Jump forward to a clear landing spot. Obstacles can shorten the distance.','Face an escape route before casting. The jump deals no damage.']
};
const format = n => +n.toFixed(2);
export function describe(d,skills,gear) {
  const l = id => id===d.skill ? Math.max(d.level,skills.level(id)) : skills.level(id);
  const stats=[], effect=d.effect, time=spellTime(l,d);
  const stat = ['shield','heal','block'].includes(effect) ? effect : 'magic';
  const amount = spell(l,d) * (1+(gear[stat] || 0));
  if (!['light','move','mend'].includes(effect)) {
    const label = {shield:'Absorbs',heal:'Health restored',block:'Thorn damage'}[effect] || 'Damage';
    stats.push([label, format(amount)]);
  }
  if (['light','freeze','shield','block'].includes(effect)) stats.push(['Duration', format(time)+' s']);
  if (d.travel && d.shape!=='point' || effect==='move') stats.push(['Max range',format(far(l,d))+' m']);
  if (d.shape==='point' && ['freeze','pull'].includes(effect)) stats.push(['Target range','6 m']);
  if (d.id==='fireball') stats.push(['Burn damage',Math.floor(time/d.linger.tick)+' × '+format(amount*TICK*burn(l))]);
  if (effect==='block') stats.push(['Thorn interval',d.linger.tick+' s']);
  if (d.id==='frost_ring' || d.id==='ice_shard') {
    const ring=d.id==='frost_ring', slow=ring ? TUNE.chill.ring_slow : step(l,'frostcraft','slow');
    if (slow) stats.push(['Slow',format(slow*100)+'% for '+format((ring?TUNE.chill.ring:TUNE.chill.shard)*step(l,'frostcraft','long',1))+' s']);
  }
  if (effect==='heal') stats.push(['Venom removed',step(l,'mending','clean')?'100%':'70%']);
  if (effect==='mend') stats.push(['Repairs','1 object']);
  stats.push(['Cooldown', format(cool(l,d)*(1-(gear.haste||0)))+' s']);
  return stats;
}
