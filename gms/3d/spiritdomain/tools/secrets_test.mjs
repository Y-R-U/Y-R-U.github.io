// Secrets, companions and titles (lane 9a). Run alone (node tools/secrets_test.mjs) or from tools/test.mjs.
import { generateZone } from '../js/world/generate.js';
import { createSim } from '../js/sim/sim.js';
import { SECRETS, SECRET, secretsOf, REACH } from '../js/data/secrets.js';
import { TITLES, TITLE_IDS } from '../js/data/titles.js';
import { PETS, PET_IDS } from '../js/data/pets.js';
import { SKILLS, STARTER_SKILLS, SECRET_SKILLS } from '../js/data/skills.js';
import { UNIQUES, UNIQUE_IDS, SECRET_UNIQUE_IDS } from '../js/data/items_unique.js';
import { BOSSES } from '../js/data/bosses.js';
import { RELICS } from '../js/data/relics.js';
import * as M from '../js/meta/meta.js';
import * as SV from '../js/meta/save.js';
import { readFileSync } from 'node:fs';
import { brawl } from './rpg_test.mjs';

const still = { mx: 0, mz: 0, aimX: 0, aimZ: 0 };
const store = () => { const d = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; } }; };
function mk(dim, o = {}) { const zone = generateZone(dim, o.seed || 1); return createSim({ seed: o.seed || 1, zone, stage: o.stage ?? 6, dim, loadout: o.loadout || {}, god: o.god }); }
function standBy(s, q, n = 3) { const P = s.state.player; P.x = P.px = q.x + q.r + 0.9; P.z = P.pz = q.z; for (let i = 0; i < n; i++) s.step(still); s.drainEvents(); }
const evs = (s, t) => s.drainEvents().filter((e) => e.t === t);

export async function secretsTests(ok) {
  // ---- tables ----
  const street = SECRETS.filter((s) => !s.where), kinds = (k) => SECRETS.filter((s) => s.reward[k]);
  ok(SECRETS.length >= 44 && new Set(SECRETS.map((s) => s.id)).size === SECRETS.length, 'at least 44 secrets, ids unique', SECRETS.length);
  ok(Array.from({ length: 10 }, (_, i) => secretsOf(i + 1).length).every((n) => n === 4), 'four secrets in every dimension D1-D10');
  ok(SECRETS.filter((s) => s.where === 'sanctum').length >= 2 && SECRETS.filter((s) => s.where === 'menu').length >= 2, 'two in the Sanctum, two in the menus');
  ok(kinds('item').length >= 12 && kinds('boss').length >= 5 && kinds('skill').length >= 6 && kinds('pet').length >= 6 && kinds('title').filter((s) => !s.reward.boss).length >= 10, 'reward mix: 12 items, 10 titles, 5 bosses, 6 skills, 6 companions',
    `items ${kinds('item').length} titles ${kinds('title').filter((s) => !s.reward.boss).length} bosses ${kinds('boss').length} skills ${kinds('skill').length} pets ${kinds('pet').length}`);
  ok(SECRETS.every((s) => { const r = s.reward; return (!r.item || UNIQUES[r.item]?.secret) && (!r.title || TITLES[r.title]) && (!r.skill || SKILLS[r.skill]?.secret) && (!r.pet || PETS[r.pet]) && (!r.boss || BOSSES[r.boss]?.secretBoss) && s.name && s.line; }), 'every reward points at a real secret-only thing');
  ok(SECRETS.filter((s) => s.cond).length >= 8 && SECRETS.every((s) => !s.cond?.relic || RELICS[s.cond.relic]), 'eight or more are conditional; relic conditions name real relics', SECRETS.filter((s) => s.cond).length);
  ok(SECRET_UNIQUE_IDS.length >= 12 && SECRET_UNIQUE_IDS.every((u) => !UNIQUE_IDS.includes(u)), 'secret uniques never roll as random drops', SECRET_UNIQUE_IDS.length);
  { const dead = []; for (const u of SECRET_UNIQUE_IDS) { const b = UNIQUES[u].base, f = (on, murk) => { const m = M.createMeta(); M.give(m, { uid: 0, base: b, r: 4, ilvl: 5, plus: 0, aff: [], u: on ? u : undefined }, true); return brawl(M.loadout(m), 14, murk).dig; }; if (f(true) === f(false) && f(true, true) === f(false, true)) dead.push(u); }
    ok(!dead.length, 'every secret unique changes the fight', dead.join(' ') || SECRET_UNIQUE_IDS.length + ' checked'); }
  { const dead = []; for (const k of SECRET_SKILLS) { const f = (id) => brawl({ skills: [id, 'pulse'] }, 8).dig; if (f(k) === f('swallows')) dead.push(k); } ok(!dead.length, 'every secret skill does something in a fight', dead.join(' ') || SECRET_SKILLS.length + ' checked'); }
  ok(SECRET_SKILLS.length >= 6 && SECRET_SKILLS.every((k) => !STARTER_SKILLS.includes(k)) && Object.keys(SKILLS).length >= 12, 'six or more secret-only skills, twelve skills in all', SECRET_SKILLS.length);
  ok(TITLE_IDS.length >= 25 && TITLE_IDS.includes('mimicBreaker') && TITLE_IDS.every((id) => TITLES[id].mods().length && TITLES[id].text && (TITLES[id].how || TITLES[id].secret || id === 'mimicBreaker')), '25+ titles, each with a bonus and a way to earn it', TITLE_IDS.length);
  ok(SECRETS.every((s) => !s.reward.title || TITLES[s.reward.title].secret === s.id), 'each secret title knows its secret');
  ok(PET_IDS.length >= 6 && ['wisp', 'cat', 'rat', 'moth', 'wren', 'dog'].every((p) => PETS[p]), 'six or more companions, the brief’s six among them', PET_IDS.length);
  { const src = readFileSync(new URL('../js/render/bestiary/index.js', import.meta.url), 'utf8'); const miss = kinds('boss').filter((s) => !src.includes(`odd('${s.reward.boss}'`)); ok(!miss.length, 'every secret mini-boss has its recoloured body', miss.map((s) => s.reward.boss).join(' ')); }

  // ---- placement: every dimension, three seeds ----
  { const bad = [];
    for (let d = 1; d <= 10; d++) for (const seed of [1, 7, 23]) {
      const s = mk(d, { seed }), W = s.W, z = W.zone, L = z.secrets; if (L.length !== 4) { bad.push(`D${d}/${seed} has ${L.length}`); continue; }
      W.nav.flood(z.anchor.x, z.anchor.z, 400);
      for (const q of L) {
        z.collider.remove(q); const clear = z.walkable(q.x, q.z, q.r + 0.2); z.collider.add(q);
        const reach = Array.from({ length: 16 }, (_, i) => [q.x + Math.cos(i * 0.39) * (q.r + 0.8), q.z + Math.sin(i * 0.39) * (q.r + 0.8)]).some(([x, zz]) => W.nav.reachable(x, zz) && Math.hypot(x - q.x, zz - q.z) - q.r < REACH);
        if (!q.placed || !clear) bad.push(`${q.id}@D${d}/${seed} not on clear ground`);
        if (!reach) bad.push(`${q.id}@D${d}/${seed} unreachable`);
        if (!W.domain.contains(q.x, q.z)) bad.push(`${q.id}@D${d}/${seed} outside the final light`);
        if (Math.hypot(q.x - SECRET[q.id].at[0], q.z - SECRET[q.id].at[1]) > 3) bad.push(`${q.id} drifted ${Math.hypot(q.x - SECRET[q.id].at[0], q.z - SECRET[q.id].at[1]).toFixed(1)} m`);
      }
    }
    ok(!bad.length, 'every dimension places its four: clear ground, reachable, inside the final light, near their spot', bad.slice(0, 4).join(' | ') || '30 maps');
  }

  // ---- touching one: reach, light, exactly once, save ----
  { const s = mk(1), W = s.W, S = s.state, q = S.secrets.find((x) => x.id === 'd1sword');
    standBy(s, q); const P = S.player; P.x = P.px = q.x + 6; P.z = P.pz = q.z; s.step(still); s.drainEvents();
    ok(!W.secretNear() && !s.act({ t: 'secret' }), 'nothing to touch from 6 m away');
    const s0 = mk(1, { stage: 0 }), q0 = s0.state.secrets.find((x) => x.id === 'd1sword'); standBy(s0, q0);
    ok(!s0.W.domain.contains(q0.x, q0.z) && !s0.W.secretNear(), 'out in the dark (stage 0) it cannot be touched');
    standBy(s, q); const got = s.act({ t: 'secret' }), e = evs(s, 'secret');
    ok(got && e.length === 1 && e[0].id === 'd1sword', 'within reach and in the light: found');
    standBy(s, q); ok(!W.secretNear() && !s.act({ t: 'secret' }), 'a found one cannot be found again this run');
    s.step({ ...still, interact: true }); ok(!evs(s, 'secret').length, 'F on a spent one does nothing');
    const s2 = mk(1), q2 = s2.state.secrets.find((x) => x.id === 'd1drawers'); standBy(s2, q2); s2.step({ ...still, interact: true });
    ok(evs(s2, 'secret').length === 1, 'the F key (interact) finds it too');
    const m = M.createMeta(), a = M.claimSecret(m, 'd1sword'), b = M.claimSecret(m, 'd1sword');
    ok(a?.item?.u === 'ceremonialBlade' && !b && m.inv.filter((it) => it.u === 'ceremonialBlade').length === 1, 'the reward is paid exactly once');
    for (const id of ['d1drawers', 'd1tapestry', 'd2teacup', 'mLogo']) M.claimSecret(m, id);
    const st = store(); SV.writeSave(m, st); const back = SV.loadSave(st).meta;
    ok(back.secrets.length === 5 && back.pets.includes('rat') && back.titles.includes('weaver') && back.secretSkills.includes('undertow') && back.titles.includes('persistent') && !M.claimSecret(back, 'd1sword'), 'found secrets, companions, titles and skills survive a save and load');
    const L = M.loadout(back); ok(L.secrets.found.length === 5 && L.pet === 'rat', 'the run’s loadout knows what is found and who follows');
    const s3 = mk(1, { loadout: L }); ok(s3.state.secrets.filter((x) => x.done).map((x) => x.id).sort().join() === 'd1drawers,d1sword,d1tapestry', 'a new run starts with found ones spent');
    let every = 0; const mm = M.createMeta(); mm.relics.push('brokenRecord'); mm.cleared = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, 600])); mm.final.cleared = true;
    for (const sc of SECRETS) { const r = M.claimSecret(mm, sc.id); if (r) every++; }
    ok(every === SECRETS.length && mm.secrets.length === SECRETS.length && mm.pets.length === PET_IDS.length && mm.secretSkills.length === SECRET_SKILLS.length, 'claiming all of them pays every companion and skill', `${mm.pets.length} pets ${mm.secretSkills.length} skills`);
    ok(TITLE_IDS.filter((id) => TITLES[id].secret || (TITLES[id].how && !['ascendant', 'purifier', 'deepWalker', 'goodCompany'].includes(id))).every((id) => mm.titles.includes(id)), 'and every secret and achievement title', TITLE_IDS.filter((id) => !mm.titles.includes(id)).join(' '));
  }

  // ---- conditions gate ----
  { { const a = mk(1, { loadout: { secrets: { cleared: false } } }), qa = a.state.secrets.find((x) => x.id === 'd1demand'); standBy(a, qa); ok(!a.act({ t: 'secret' }) && evs(a, 'secretNo')[0]?.why === 'cleared', 'cleared: an unbeaten street keeps its debt collector'); }
    { const s = mk(1, { loadout: { secrets: { cleared: true } } }), q = s.state.secrets.find((x) => x.id === 'd1demand'); standBy(s, q); ok(s.act({ t: 'secret' }) === true, 'cleared: a beaten street lets it out'); }
    { const a = mk(3, { loadout: { secrets: { relics: [] } } }), qa = a.state.secrets.find((x) => x.id === 'd3sign'); standBy(a, qa); const b = mk(3, { loadout: { secrets: { relics: ['brokenRecord'] } } }), qb = b.state.secrets.find((x) => x.id === 'd3sign'); standBy(b, qb);
      ok(!a.act({ t: 'secret' }) && b.act({ t: 'secret' }), 'relic: the sign wants the Broken Record'); }
    { const a = mk(5, { stage: 3 }), b = mk(5, { stage: 4 }), qa = a.state.secrets.find((x) => x.id === 'd5board'), qb = b.state.secrets.find((x) => x.id === 'd5board');
      a.W.domain.contains = () => true; standBy(a, qa); standBy(b, qb); ok(!a.act({ t: 'secret' }) && evs(a, 'secretNo')[0]?.why === 'stage' && b.act({ t: 'secret' }), 'stage: the board waits for stage 4'); }
    { const a = mk(10, { loadout: { secrets: { final: false } } }), b = mk(10, { loadout: { secrets: { final: true } } }), qa = a.state.secrets.find((x) => x.id === 'd10chair'), qb = b.state.secrets.find((x) => x.id === 'd10chair'); standBy(a, qa); standBy(b, qb);
      ok(!a.act({ t: 'secret' }) && b.act({ t: 'secret' }), 'final: the empty chair waits for the Mimic to break'); }
    { const a = mk(8, { loadout: { secrets: { count: 11 } } }), b = mk(8, { loadout: { secrets: { count: 12 } } }), qa = a.state.secrets.find((x) => x.id === 'd8kennel'), qb = b.state.secrets.find((x) => x.id === 'd8kennel'); standBy(a, qa); standBy(b, qb);
      ok(!a.act({ t: 'secret' }) && b.act({ t: 'secret' }), 'count: the kennel wants twelve found first'); }
    { const s = mk(4), q = s.state.secrets.find((x) => x.id === 'd4gnome'); standBy(s, q); s.W.spawnFoe('anomaly', q.x + 3, q.z, {}); const no = s.act({ t: 'secret' }) === false && evs(s, 'secretNo')[0]?.why === 'quiet';
      for (const e of s.state.foes) e.hp = 0; s.step(still); s.step(still); s.drainEvents(); standBy(s, q, 1); ok(no && s.act({ t: 'secret' }) === true, 'quiet: not while anything is watching'); }
  }

  // ---- secret mini-bosses: spawn, fight, die, pay ----
  { const bad = [];
    for (const sc of SECRETS.filter((x) => x.reward.boss)) {
      const s = mk(sc.dim, { loadout: { secrets: { cleared: true, relics: ['brokenRecord'], final: true, count: 99 } }, god: true }), W = s.W, S = s.state, q = S.secrets.find((x) => x.id === sc.id);
      standBy(s, q); if (!s.act({ t: 'secret' })) { bad.push(sc.id + ' would not wake'); continue; }
      let b = null; for (let i = 0; i < 200 && !b; i++) { s.step(still); b = S.mini && S.foes.find((e) => e.boss && e.secret === sc.id); }
      if (!b) { bad.push(sc.id + ' no boss'); continue; }
      const moves = new Set(); let won = null, drop = false;
      for (let i = 0; i < 60 * 60 && !won; i++) { s.step(still); if (i > 180 && i % 6 === 0 && b.hp > 0) W.hurtFoe(b, b.maxHp * 0.02, { src: 'hit' }); if (b.move) moves.add(b.move.id || b.move); for (const e of s.drainEvents()) { if (e.t === 'secretWon') won = e; if (e.t === 'itemDrop' && e.r >= 4 && e.big) drop = true; } }
      if (!won) bad.push(`${sc.id} never paid (hp ${b.hp | 0})`); else if (!drop) bad.push(sc.id + ' no legendary'); else if (moves.size < 2) bad.push(sc.id + ' only ' + moves.size + ' moves');
      if (S.secrets.find((x) => x.id === sc.id).done !== true) bad.push(sc.id + ' not spent');
      const m = M.createMeta(); const r = M.claimSecret(m, sc.id); if (!m.titles.includes(sc.reward.title) || r.kind !== 'boss') bad.push(sc.id + ' title');
    }
    ok(!bad.length, `all ${SECRETS.filter((x) => x.reward.boss).length} secret mini-bosses wake, fight with 2+ moves, die, drop a legendary and pay their title`, bad.join(' | '));
    const s = mk(1, { loadout: { secrets: { cleared: true } } }), q = s.state.secrets.find((x) => x.id === 'd1demand'); standBy(s, q); s.act({ t: 'secret' }); standBy(s, q, 1);
    ok(!s.W.secretNear() && !s.act({ t: 'secret' }), 'a waking boss cannot be woken twice');
  }

  // ---- companions ----
  { const run = (pet, secs = 24, o = {}) => {
      const s = mk(o.dim || 2, { loadout: { pet, secrets: o.secrets }, seed: 5, god: true }), S = s.state, P = S.player, W = s.W; P.x = P.px = o.x ?? 2; P.z = P.pz = o.z ?? 8;
      const log = { act: 0, pulled: 0, healed: 0, shield: 0, sniff: [], finite: true, far: 0 }; let hp0 = 0;
      for (let i = 0; i < secs * 60; i++) {
        if (i % 120 === 0 && !o.calm) for (let k = 0; k < 3; k++) W.spawnFoe('anomaly', P.x + Math.cos(k * 2.1) * 5, P.z + Math.sin(k * 2.1) * 5, {});
        if (i % 90 === 30 && !o.calm) { W.put('coin', P.x + 6, P.z + 2, 1); W.put('mote', P.x - 6, P.z - 2, 1); }
        if (i % 240 === 0 && !o.calm) { P.hp = S.stats.maxHp * 0.5; P.shield = 0; hp0 = P.hp; }
        s.step({ ...still, mx: o.walk ? Math.sin(i / 90) : 0, mz: o.walk ? Math.cos(i / 70) * 0.6 : 0 });
        for (const e of s.drainEvents()) { if (e.t === 'petAct') log.act++; if (e.t === 'sniff') log.sniff.push(e.k); }
        const q = S.pet; if (q && !(Number.isFinite(q.x) && Number.isFinite(q.z) && Number.isFinite(q.y))) log.finite = false; if (q) log.far = Math.max(log.far, Math.hypot(q.x - P.x, q.z - P.z));
        if (P.shield > 0) log.shield++; if (P.hp > hp0) log.healed++;
        log.pulled += S.pickups.filter((p) => p.pull).length;
      }
      log.dig = [S.pet?.x, S.pet?.z, P.hp, P.x, P.z, S.kills, S.foes.length].map((v) => (v ?? 0).toFixed(4)).join(',');
      log.stats = S.stats; return log;
    };
    const bad = [];
    for (const id of PET_IDS) { const a = run(id), b = run(id); if (!a.finite) bad.push(id + ' NaN'); if (a.far > 18.5) bad.push(id + ' lost ' + a.far.toFixed(1)); if (a.dig !== b.dig) bad.push(id + ' not deterministic'); }
    ok(!bad.length, 'every companion stays finite, stays close and replays exactly', bad.join(' ') || PET_IDS.length + ' companions');
    const none = run(null), wisp = run('wisp'), wren = run('wren'), moth = run('moth'), rat = run('rat'), cat = run('cat'), crane = run('crane');
    ok(wisp.act >= 10 && wisp.dig !== none.dig, 'the wisp spits sparks', wisp.act);
    { const mend = (pet) => { const s = mk(2, { loadout: { pet } }), P = s.state.player; s.step(still); P.hp = s.state.stats.maxHp * 0.5; for (let i = 0; i < 250; i++) s.step(still); return P.hp; };
      ok(wren.act >= 3 && mend('wren') > mend(null) + 2, 'the wren mends', `${wren.act} songs, ${mend(null).toFixed(1)} -> ${mend('wren').toFixed(1)} hp`); }
    ok(moth.act >= 1 && moth.shield > none.shield, 'the moth shields', `${moth.act} shields`);
    ok(rat.pulled > none.pulled, 'the rat fetches', `${rat.pulled} vs ${none.pulled}`);
    ok(cat.stats.aura > none.stats.aura + 1, 'the cat widens the aura', `${none.stats.aura.toFixed(1)} -> ${cat.stats.aura.toFixed(1)}`);
    ok(crane.act >= 2 && crane.dig !== none.dig, 'the crane pins them', crane.act);
    const q = SECRET.d2cage.at, dog = run('dog', 6, { calm: true, x: q[0] + 4, z: q[1] }), dog2 = run('dog', 6, { calm: true, x: q[0] + 4, z: q[1], secrets: { found: secretsOf(2).map((x) => x.id) } });
    ok(dog.sniff.length >= 3 && dog.sniff.every((k) => k > 0) && !dog2.sniff.length, 'the dog whines near an unfound secret, and is quiet once all are found', `${dog.sniff.length} whines, max ${Math.max(0, ...dog.sniff).toFixed(2)}`);
    const s = mk(2, { loadout: { pet: 'cat' } }); const a0 = s.state.stats.aura; s.act({ t: 'pet', id: null }); const a1 = s.state.stats.aura; s.act({ t: 'pet', id: 'cat' });
    ok(a1 < a0 && s.state.stats.aura === a0 && s.state.pet?.id === 'cat', 'swapping companions mid-run adds and removes their bonus cleanly');
  }

  // ---- titles ----
  { const m = M.createMeta(); m.titles.push('weaver', 'clockedIn'); m.title = 'weaver';
    const hp = (mm) => createSim({ seed: 1, zone: generateZone(1, 1), dim: 1, loadout: M.loadout(mm) }).state.stats.maxHp, base = hp(M.createMeta());
    const w = hp(m); m.title = 'clockedIn'; const c = hp(m); m.title = 'nope'; const n = hp(m);
    ok(w > base && c === base && n === base, 'only the worn title counts', `${base} / weaver ${w} / clockedIn ${c}`);
    ok(!M.wearTitle(m, 'heirApparent') && M.wearTitle(m, 'clockedIn') && m.title === 'clockedIn' && M.wearTitle(m, '') && m.title === '', 'you can only wear what you have earned');
    const a = M.createMeta(); a.cleared[1] = 600; a.cleared[2] = 700; a.stats.kills = 6000; const got = M.checkTitles(a);
    ok(got.includes('evictor') && got.includes('diver') && got.includes('purifier') && !got.includes('lastDance') && M.checkTitles(a).length === 0, 'achievement titles arrive once, when earned', got.join(' '));
    const old = M.createMeta(); old.titles = ['mimicBreaker']; old.cleared[1] = 600; const st = store(); st.setItem(SV.SAVE_KEY, JSON.stringify(old)); const back = SV.loadSave(st).meta;
    ok(back.title === 'mimicBreaker' && back.titles.includes('evictor'), 'an old save keeps wearing Mimic-Breaker and picks up the titles it already earned', back.title);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let bad = 0; await secretsTests((c, m, d = '') => { if (!c) bad++; console.log(`${c ? 'ok  ' : 'FAIL'} ${m}${d !== '' ? '  [' + d + ']' : ''}`); });
  console.log(bad ? `\n${bad} FAILED` : '\nall passed'); process.exit(bad ? 1 : 0);
}
