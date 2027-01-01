// Item effects are percentages. The first fourteen IDs also occur in older saves.
import { TUNE } from './tuning.js';
import { stack, step } from './figures.js';
export const RARITY = [
  ['Uncommon', '#68efaf'], ['Rare', '#6acaff'], ['Epic', '#ff7086'],
  ['Mythic', '#ff994f'], ['Legendary', '#ffdc69']
];
export const SELL_LEVEL = 2;
export const VALUES = [10, 25, 60, 140, 350];
export const EFFECT = {
  life: ['Maximum health', 'Raises your health limit. Rest or heal to fill the extra space.'],
  armour: ['Damage blocked', 'Reduces incoming hits before your shield absorbs damage.'],
  melee: ['Melee damage', 'Strengthens every swing of your weapon.'],
  magic: ['Spell damage', 'Strengthens damaging spells, including lingering fire.'],
  crit: ['Critical chance', 'Each swing or spell hit can deal double damage.'],
  dodge: ['Dodge chance', 'Automatically avoids an entire hit. Does not avoid puddles.'],
  haste: ['Faster casting', 'Shortens the cooldown of newly cast spells, including your shield.'],
  shield: ['Shield strength', 'A new bubble absorbs more damage before breaking.'],
  regen: ['Recovery rate', 'Restores health faster once you are out of danger.'],
  heal: ['Healing power', 'Your healing spell restores more health per cast.'],
  thorns: ['Damage returned', 'Sends part of the incoming hit back to the attacker.'],
  venom: ['Venom resistance', 'Shortens the duration of new poison effects.'],
  heavy: ['Heavy damage', 'Powers up the heavy strikes of your melee combo.'],
  drain: ['Life steal', 'Heals you for a share of damage dealt to creatures.'],
  rush: ['Finishing damage', 'Boosts melee and spells when your health is below half.']
};
const rows = [
  ['fluff','Suspicious Fluff','wool',0,{regen:25},'mouse'],
  ['goo','Bottled Grudge','vial',0,{venom:35,armour:4},'rat'],
  ['leaf','Offended Leaf','leaf',0,{haste:12},'thorn'],
  ['coal','Royal Briquette','stone',3,{melee:20,heavy:18},'king'],
  ['hat','Hard Hat','helm',3,{armour:16,life:12},'foreman'],
  ['quill','Black Quill','feather',3,{thorns:35,dodge:6},'swan'],
  ['knot','Warm Knot','knot',3,{drain:5,armour:10},'log'],
  ['nozzle','Brass Nozzle','nozzle',2,{heavy:18,haste:8},'hose'],
  ['tidebell','Bell of the Ninth Tide','tidebell',4,{magic:16,haste:12,dodge:7},'harbour'],
  ['keys','Keys to Everything','keyring',4,{armour:14,crit:9,haste:9},'lord'],
  ['soap','Sea Salt Soap','soap',1,{dodge:9},'queue'],
  ['card','Sunset Postcard','card',1,{life:16},'grout'],
  ['wick','Last Light','candle',2,{magic:18,heal:10},'lamps'],
  ['spoon','Silver Spoon','spoon',2,{crit:9,heavy:14},'thief'],
  ['flag','Victory Banner','flag',2,{rush:38},'brawl'],
  ['stub','Golden Ticket','ticket',2,{heal:25,life:8},'clapping'],
  ['bill','Concert Programme','music',2,{haste:14,magic:9},'band'],
  ['acorn','Grumblewood’s Acorn','acorn',4,{life:22,regen:32},'keeper'],
  ['blade','Copper Fang','sword',0,{melee:12}],
  ['heart','Ember Heart','heart',0,{life:12}],
  ['star','Starlit Wand','wand',0,{magic:14}],
  ['buckler','Oak Buckler','shield',0,{armour:9}],
  ['eye','Cat’s Eye','eye',0,{crit:7}],
  ['potion','Rosewater','vial',0,{heal:28}],
  ['thorn','Briar Rose','rose',0,{thorns:24}],
  ['tooth','Wolf Tooth','tooth',0,{rush:26}],
  ['hammer','Forge Hammer','hammer',0,{heavy:26}],
  ['shell','Tide Shell','shell',0,{shield:24}],
  ['boot','Ranger Boot','boot',0,{dodge:7}],
  ['ruby','Blood Ruby','gem',1,{drain:4}],
  ['chime','Temple Bell','bell',1,{regen:32,heal:8}],
  ['ring','Moon Ring','ring',1,{shield:18,haste:7}],
  ['axe','Split Oak','axe',1,{melee:9,heavy:17}],
  ['watch','Pocket Watch','watch',1,{haste:16}],
  ['plume','Wind Feather','feather',1,{dodge:6,crit:5}],
  ['mushroom','Nightcap','cap',1,{venom:40,regen:22}],
  ['book','Cinder Codex','book',1,{magic:18}],
  ['clover','Lucky Clover','clover',1,{crit:10}],
  ['pear','Honey Pear','pear',1,{life:10,heal:16}],
  ['mail','Iron Guard','shield',2,{armour:12,thorns:18}],
  ['draught','Crimson Draught','vial',2,{drain:5,rush:14}],
  ['frost','Winterglass','gem',2,{magic:14,shield:20}],
  ['dagger','Widow’s Kiss','sword',2,{crit:8,melee:12}],
  ['lantern','Wayfinder','lamp',2,{haste:10,regen:30}],
  ['opal','Serpent Band','ring',2,{venom:46,crit:10}],
  ['bone','Fossil Fang','tooth',2,{armour:10,heavy:24}],
  ['wings','Phoenix Pin','feather',3,{dodge:11,regen:26}],
  ['sun','Sunbreaker','hammer',3,{heavy:40,crit:8}],
  ['grimoire','Astral Atlas','book',3,{magic:19,haste:13}],
  ['lily','Wildfire Rose','rose',3,{drain:6,thorns:23}],
  ['crown','Dawn Crown','crown',4,{life:17,crit:12,armour:9}],
  ['reaper','Harvest Moon','axe',4,{melee:19,drain:6,rush:18}],
  ['nova','Falling Star','wand',4,{magic:22,crit:10,haste:10}],
  ['aegis','Golden Aegis','shield',4,{armour:16,thorns:32,shield:24}]
];
export const ITEMS = Object.fromEntries(rows.map(([id,name,art,tier,stats,from]) => [id,{name,art,tier,stats,from,keep:id==='acorn'}]));
export const DROPS = Object.fromEntries(rows.filter(r => r[5]).map(([id,,,,,from]) => [from,id]));
const pools = RARITY.map((_,i) => rows.filter(r => !r[5] && r[3] === i).map(r => r[0]));
export function loot(kind, boss, level, random = Math.random) {
  const native = DROPS[kind];
  if (native && (boss || ITEMS[native].tier >= 3 || random() < 0.25)) return native;
  const roll = random() / (1 + Math.min(1, level / 50));
  const tier = boss ? (roll < .12 ? 4 : roll < .5 ? 3 : 2) : roll < .01 ? 4 : roll < .05 ? 3 : roll < .16 ? 2 : roll < .42 ? 1 : 0;
  return pools[tier][Math.floor(random() * pools[tier].length)];
}
export const UNLOCKS = [['gathering',3],['shaping',6],['warding',12],['gathering',22],['shaping',35],['warding',55],['gathering',80]];
// Independent defensive rolls combine without ever reaching immunity.
const independent = new Set(['crit','dodge','armour','venom','haste']);
export function effects(s, good) {
  const scale = good * (1 + .22 * Math.log2(s.n)), result = {};
  for (const [key, base] of Object.entries(ITEMS[s.id].stats)) {
    result[key] = independent.has(key) ? 1 - (1 - base / 100) ** scale : base * scale / 100;
  }
  return result;
}
export function createBag(saved, skills) {
  const slots = {}, ground = structuredClone(saved?.ground || {}), active = [];
  const stats = {}, level = skills.level, goods = {};
  for (const [id, g] of Object.entries(TUNE.shop.goods)) { const n = saved?.goods?.[id]; if (Number.isSafeInteger(n) && n > 0) goods[id] = Math.min(n, g.most); }
  let zone, position, coins = Number.isSafeInteger(saved?.coins) && saved.coins>0 ? saved.coins : 0;
  const api = {
    // goods: what comes from the crate and is no find: { id: how many }, js/game/shop.js. full: the flask, once for every visit over there
    slots, active, stats, goods, full: false, version: 0,
    get coins() { return coins; },
    get tradeBonus() { return Math.max(0,level('gathering')-SELL_LEVEL)*2; },
    spend(n) { if (!Number.isSafeInteger(n) || n < 0 || n > coins) return false; coins -= n; return true; },
    price(id,n=1) {
      if (!Object.hasOwn(ITEMS,id) || level('gathering')<SELL_LEVEL || !Number.isSafeInteger(n) || n<1) return 0;
      return Math.floor(VALUES[ITEMS[id].tier] * n * (100 + api.tradeBonus) / 100);
    },
    sell(k,n) {
      const floor = k.startsWith('@'), idx = +k.slice(1);
      const s = floor ? api.floor[idx] : slots[k];
      if (!s || s.n<n) return 0;
      const payout = api.price(s.id,n);
      if (!payout || !Number.isSafeInteger(coins+payout)) return 0;
      coins += payout; s.n -= n;
      if (floor) { if (!s.n) api.floor.splice(idx,1); api.version++; }
      else if (!s.n) { delete slots[k]; api.off(k); }
      else api.refresh();
      return payout;
    },
    get good() { return step(level,'gathering','finds',1); },
    get stack() { return stack(level); },
    get pack() { return TUNE.bag.pack.filter(([l]) => level('shaping') >= l).at(-1)[1]; },
    get places() { return ['pocketL','pocketR','hand', ...Array.from({length:api.pack-3}, (_,i) => 'pack'+i)]; },
    get nextPack() { return TUNE.bag.pack.find(([l]) => level('shaping') < l); },
    get locks() { return UNLOCKS.filter(([id,l]) => level(id)<l); },
    get capacity() { return 1 + UNLOCKS.length - api.locks.length + (goods.hook ? 1 : 0); },
    get floor() { return ground[zone] || []; },
    enter(id, at) { zone=id; position=at; api.version++; },
    refresh() {
      const power = api.good;
      for (const k in EFFECT) stats[k]=0;
      for (const k of active) for (const [id,v] of Object.entries(effects(slots[k],power))) {
        stats[id] += v * (independent.has(id) ? 1-stats[id] : 1);
      }
    },
    activate(k, replace) {
      if (!slots[k] || active.includes(k)) return false;
      const i = active.indexOf(replace);
      if (i>=0) active[i]=k;
      else if (active.length<api.capacity) active.push(k);
      else return false;
      api.refresh(); return true;
    },
    off(k) { const i=active.indexOf(k); if(i>=0) active.splice(i,1); api.refresh(); },
    add(id) {
      if (!Object.hasOwn(ITEMS,id)) return null;
      const l=api.places, limit=api.stack;
      const k=[...active,...l].find(p=>slots[p]?.id===id && slots[p].n<limit) || l.find(p=>!slots[p]);
      if (!k) return null;
      if (slots[k]) slots[k].n++; else slots[k]={id,n:1};
      if (active.includes(k)) api.refresh();
      return k;
    },
    take(k) { const s=slots[k]; if (!s) return null; if (--s.n<=0) {delete slots[k]; api.off(k);} else api.refresh(); return s.id; },
    leave(id,n=1,at=position) {
      const list=ground[zone] ||= [], {x,z}=at;
      const match=list.find(s=>s.id===id && Math.hypot(s.x-x,s.z-z)<.25);
      if (match) match.n+=n; else list.push({id,n,x,z});
      api.version++;
    },
    drop(k) {
      const s=slots[k]; if (!s || ITEMS[s.id].keep) return false;
      api.leave(s.id,s.n); delete slots[k]; api.off(k); return true;
    },
    room(id) {
      return api.places.reduce((n,k) => n + (!slots[k] ? api.stack : slots[k].id===id ? Math.max(0,api.stack-slots[k].n) : 0),0);
    },
    pickup(i, dest) {
      const s=api.floor[i]; if (!s) return false;
      const before=s.n;
      if (dest && api.places.includes(dest)) {
        const old=slots[dest];
        if (old && old.id===s.id && old.n>=api.stack) return false;
        if (old && old.id!==s.id && !api.drop(dest)) return false;
        const place=slots[dest] ||= {id:s.id,n:0}, count=Math.min(s.n,api.stack-place.n);
        s.n-=count; place.n+=count; api.refresh();
      } else {
        for (const k of [...new Set([...active,...api.places])]) {
          if (slots[k]?.id!==s.id) continue;
          const count=Math.min(s.n,api.stack-slots[k].n); slots[k].n+=count; s.n-=count;
        }
        for (const k of api.places) if (!slots[k] && s.n) {const n=Math.min(s.n,api.stack); slots[k]={id:s.id,n}; s.n-=n;}
        api.refresh();
      }
      if (!s.n) api.floor.splice(i,1);
      api.version++; return s.n<before;
    },
    move(a,b) {
      if (a===b || !slots[a] || !api.places.includes(b)) return;
      const x=slots[a], y=slots[b];
      if (y?.id===x.id && y.n<api.stack) {
        const n=Math.min(api.stack-y.n,x.n); y.n+=n; x.n-=n;
        if (!x.n) { delete slots[a]; if (active.includes(a) && !active.includes(b)) active[active.indexOf(a)]=b; else api.off(a); }
      } else {
        if (y) slots[a]=y; else delete slots[a]; slots[b]=x;
        active.forEach((k,i)=>{ if(k===a) active[i]=b; else if(k===b) active[i]=a; });
      }
      api.refresh();
    },
    toJSON: () => structuredClone({slots,active,ground,coins,goods})
  };
  for (const k of api.places) {
    const s=(saved?.slots || saved)?.[k];
    if (s && Object.hasOwn(ITEMS,s.id) && s.n>0) slots[k]={id:s.id,n:Math.min(api.stack,Math.floor(s.n))};
  }
  for (const k of saved?.active || []) api.activate(k);
  if (!saved?.slots) {
    for (const id of ['blade','heart','star']) if (!Object.values(slots).some(s=>s.id===id)) api.add(id);
    api.activate(Object.keys(slots)[0]);
  }
  api.refresh();
  return api;
}
