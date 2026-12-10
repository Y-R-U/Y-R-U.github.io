// Sim test suite. node tools/sim/test.mjs [--quick]
import { createGame, newState, loadGame, unlinkMinutes, SANDBOX_RENT, GAME_MIN } from '../../js/sim/game_state.js';
import { ROOM_TIER, ROOM_ITEMS } from '../../js/data/rooms.js';
import { BOT_MODEL, BOT_AWAY_CAP, BOT_DAY_HOURS } from '../../js/data/bots.js';
import { botWhere, botJobMin, botRate } from '../../js/sim/bots.js';
import { KIOSK_LEVELS, KIOSK_REP, KIOSK_AWAY_CAP, KIOSK_MODES } from '../../js/data/kiosk.js';
import { L as levelL } from '../../js/data/balance.js';
import { CONSUMABLES } from '../../js/data/economy.js';
import { consumableCost } from '../../js/sim/economy.js';
import { FEED, feedPrice, chargePrice, SOCKET_CHARGE } from '../../js/data/socket.js';
import { lookCost, COLOUR_PRICE, FINISHES, DECALS, FACES, VENUES } from '../../js/data/salon.js';
import { runBots as runBotHarness } from './bots.mjs';
import { runProperty } from './property.mjs';
import { runRace } from './race.mjs';
import { RACE, RIVALS, raceFee } from '../../js/data/race.js';
import { LET, SHARE_VENUES, TICKERS } from '../../js/data/property.js';
import { newEx, exAdvance } from '../../js/sim/property.js';
import { CHIP_WEEK_CAP, CHIP_ENDINGS, LEADS, NOTES } from '../../js/data/chip.js';
import { chipRate } from '../../js/sim/chip.js';
import { createRng, rngFor } from '../../js/sim/rng.js';
import { driftStep, driftLabel, driftLook, DRIFT_DAYS } from '../../js/sim/body.js';
import { activityStep, activityCut, ACTIVITIES, newHumanSide, noteDue, tieTalk, TIE_MAX, openAt, HOURS, gymUnlocked, scanReport, arcNext, ARC_END } from '../../js/sim/humans.js';
import { createSaveStore, memoryStorage, serialize, deserialize, migrate, SAVE_VERSION, SAVE_PREFIX } from '../../js/sim/save.js';
import { rollItem, rollKillLoot, rarityWeights, newLootState, itemFR, salvageYield } from '../../js/sim/loot.js';
import { generateBoard, validateMission, sitesFor, missionLevel } from '../../js/sim/missions.js';
import { buildStoryMission, newStoryState } from '../../js/sim/story.js';
import { enemyDef } from '../../js/sim/enemies.js';
import { xpNext, LEGACY_XP } from '../../js/sim/economy.js';
import { uiConfig, toUiItem, toUiBoard, toUiWarehouse, toUiContract, toUiComplete } from '../../js/sim/ui_adapt.js';
import { RARITIES, RARITY_INDEX, SLOTS, RARITY_BANDS, POWERS } from '../../js/data/loot.js';
import { STORY_MISSIONS } from '../../js/data/story.js';
import { DISTRICTS, DISTRICT_ORDER } from '../../js/data/districts.js';
import { THREATS } from '../../js/data/missions.js';
import { runBalance, P2A_ARCH, P2A_TWISTS } from './balance.mjs';
import { FRAMES, SKILLS, SYNC_MODS } from '../../js/data/frames.js';
import { SCRIPTS, SPEAKERS } from '../../js/data/story_a1.js';
import { VEILS, UNVEILED } from '../../js/data/veils.js';
import { codexView } from '../../js/sim/story.js';

const QUICK = process.argv.includes('--quick');
let pass = 0, fail = 0;
const failures = [];
function test(name, fn) {
  const t0 = Date.now();
  try { fn(); pass++; console.log(`  ok   ${name} (${Date.now() - t0} ms)`); }
  catch (e) { fail++; failures.push(name); console.log(`  FAIL ${name}\n       ${e.stack?.split('\n').slice(0, 3).join('\n       ') || e}`); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
const eq = (a, b, msg) => assert(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)?.slice(0, 200)} != ${JSON.stringify(b)?.slice(0, 200)}`);
const newGame = (seed = 7) => { const g = createGame({ seed, store: createSaveStore(memoryStorage()) }); g.noAutosave = true; return g; };

// Completes the current contract through the real state machine: fires the twist at its step, picks the first non-fail choice.
function playThrough(g) {
  const c = g.state.contract;
  let guard = 0;
  while (g.state.contract && guard++ < 100) {
    const tw = c.mission.twist;
    if (tw && !c.twistFired && c.stepIndex >= (tw.atStep ?? 0)) g.fireTwist();
    const s = g.currentStep();
    let r;
    if (s?.type === 'choose') {
      const i = Math.max(0, s.options.findIndex(o => !o.fail));
      r = g.completeStep({ choice: i, outcome: s.options[i].outcome });
    } else r = g.completeStep({});
    if (r.failed) return { failed: true };
    if (r.done) return g.finishContract({ time: c.mission.parTime });
  }
  throw new Error('contract never finished');
}

console.log('determinism');
test('rng: same seed same stream, split does not advance parent', () => {
  const a = createRng('x'), b = createRng('x');
  for (let i = 0; i < 100; i++) assert(a.next() === b.next(), 'stream diverged');
  const before = a.state.slice();
  a.split('child').next();
  eq(a.state, before, 'split advanced parent');
  const s = a.state; const v = a.next(); a.state = s; assert(a.next() === v, 'state restore');
});
test('board, loot and a 2 h bot run are identical for the same seed', () => {
  const g1 = newGame(99), g2 = newGame(99);
  eq(g1.board(), g2.board(), 'board');
  const r1 = runBalance({ hours: 2, seed: 5, quiet: true }), r2 = runBalance({ hours: 2, seed: 5, quiet: true });
  eq(r1.final, r2.final, 'bot final state');
  eq(r1.hourly, r2.hourly, 'bot hourly');
  const r3 = runBalance({ hours: 2, seed: 6, quiet: true });
  assert(JSON.stringify(r3.hourly) !== JSON.stringify(r1.hourly), 'different seeds gave identical runs');
});
test('kill loot is a pure function of its rng', () => {
  const ctx = () => ({ rank: 'elite', level: 30, riderLevel: 30, q: 0.2, lootState: newLootState(), powers: [] });
  eq(rollKillLoot(rngFor('k', 1), ctx()), rollKillLoot(rngFor('k', 1), ctx()), 'kill loot');
});

console.log('save');
test('round-trip: serialize → deserialize → identical state and working game', () => {
  const g = newGame(3);
  g.acceptContract(g.board().story.id); playThrough(g);
  const text = serialize(g.state);
  const back = deserialize(text);
  eq(back, JSON.parse(JSON.stringify(g.state)), 'state');
  const store = createSaveStore(memoryStorage());
  store.save(g.state);
  const g2 = loadGame({ store });
  assert(g2, 'loadGame');
  eq(g2.hud(), g.hud(), 'hud after load');
  eq(g2.board(), g.board(), 'board after load');
});
test('corrupt save falls back to .bak, bad checksum throws', () => {
  const mem = memoryStorage(); const store = createSaveStore(mem);
  const g = newGame(4);
  store.save(g.state); g.addCredits(500); store.save(g.state);
  const w = JSON.parse(mem.getItem(SAVE_PREFIX + 'main'));
  assert(w.body.includes('"credits":500'), 'fixture');
  w.body = w.body.replace('"credits":500', '"credits":9999');
  mem.setItem(SAVE_PREFIX + 'main', JSON.stringify(w));
  const r = store.load();
  assert(r.ok && r.fromBackup && r.state.credits === 0, 'backup not used');
  let threw = false; try { deserialize('{"v":2,"sum":1,"body":"{}"}'); } catch { threw = true; }
  assert(threw, 'checksum mismatch accepted');
});
test(`migration v1 → v${SAVE_VERSION}`, () => {
  const s = JSON.parse(JSON.stringify(newState(1)));
  delete s.homesOwned; s.v = 1; s.player.level = 60; delete s.overclock;
  const m = migrate(s);
  assert(m.v === SAVE_VERSION, 'version');
  eq(m.homesOwned, ['pod'], 'homesOwned');
  assert(m.overclock.unlocked === 1, 'overclock unlocked for a level-60 save');
  const g = createGame({ state: m, store: createSaveStore(memoryStorage()) });
  assert(g.buyHome('apartment').reason === 'locked', 'homes work after migration');
  let threw = false; try { migrate({ v: SAVE_VERSION + 1 }); } catch { threw = true; }
  assert(threw, 'newer save accepted');
});

console.log('loot');
test('rarity frequencies follow the ECONOMY §6 bands (20k rolls per band)', () => {
  const rng = createRng('rar');
  for (const lvl of [1, 5, 10, 20, 30, 45, 55]) {
    const w = rarityWeights(lvl, 0); const tot = w.reduce((a, b) => a + b, 0);
    const n = QUICK ? 4000 : 20000, cnt = RARITIES.map(() => 0);
    for (let i = 0; i < n; i++) cnt[RARITY_INDEX[rollItem(rng, { ilvl: lvl }).rarity]]++;
    RARITIES.forEach((r, i) => {
      const exp = w[i] / tot, got = cnt[i] / n;
      assert(Math.abs(got - exp) < 0.02 + exp * 0.15, `L${lvl} ${r.id}: expected ${exp.toFixed(3)} got ${got.toFixed(3)}`);
      if (['relic', 'heirloom'].includes(r.id) && lvl < r.minLevel) assert(cnt[i] === 0, `L${lvl} rolled ${r.id} below its min level`);
    });
  }
});
test('items are well-formed: slots, affix counts, primaries scale, relic powers, no duplicate affixes', () => {
  const rng = createRng('items');
  for (let i = 0; i < (QUICK ? 3000 : 12000); i++) {
    const lvl = 1 + (i % 60);
    const it = rollItem(rng, { ilvl: lvl, q: (i % 7) * 0.1, lootState: newLootState() });
    const r = RARITIES[RARITY_INDEX[it.rarity]];
    assert(r, 'rarity ' + it.rarity);
    assert(SLOTS.includes(it.slot), 'slot ' + it.slot);
    if (it.rarity !== 'heirloom') assert(it.affixes.length === r.affixes, `${it.rarity} has ${it.affixes.length} affixes`);
    assert(new Set(it.affixes.map(a => a.id)).size === it.affixes.length, 'duplicate affix');
    assert(it.affixes.every(a => Number.isFinite(a.value)), 'affix NaN');
    assert(Object.values(it.primary).every(Number.isFinite), 'primary NaN');
    assert(it.name && it.uid && it.reqLevel <= lvl, 'name/uid/reqLevel');
    if (it.rarity === 'relic') assert(it.powers.length === 1 && POWERS.some(p => p.id === it.powers[0]), 'relic power');
    assert(itemFR(it) > 0, 'FR');
    const mats = salvageYield(it, rng);
    assert(Object.values(mats).every(v => v >= 0), 'salvage');
  }
  const low = rollItem(createRng('a'), { ilvl: 10, slot: 'chassis', rarity: 'custom' });
  const high = rollItem(createRng('a'), { ilvl: 40, slot: 'chassis', rarity: 'custom' });
  assert(high.primary.hp > low.primary.hp * 5, 'primary does not scale with ilvl');
});
test('relics do not repeat within the last 5; kill loot respects rank counts and ilvl cap', () => {
  const ls = newLootState(); const rng = createRng('rel'); const seen = [];
  for (let i = 0; i < 60; i++) { const it = rollItem(rng, { ilvl: 30, rarity: 'relic', lootState: ls }); assert(!seen.slice(-5).includes(it.powers[0]), 'relic repeated'); seen.push(it.powers[0]); }
  let bossItems = 0, bossRuns = 400;
  for (let i = 0; i < bossRuns; i++) {
    const d = rollKillLoot(rngFor('boss', i), { rank: 'boss', level: 50, riderLevel: 40, q: 0, lootState: newLootState(), powers: [] });
    bossItems += d.items.length;
    assert(d.items.every(it => it.ilvl <= 42), 'ilvl above rider+2');
    assert(d.items.some(it => RARITY_INDEX[it.rarity] >= RARITY_INDEX.prototype), 'boss without a Prototype+');
  }
  assert(bossItems / bossRuns >= 4, 'boss drops < 4 items');
});

console.log('missions');
test(`${QUICK ? '2k' : '10k'} generated contracts are valid and completable`, () => {
  const g = newGame(11);
  const S = g.state;
  const want = QUICK ? 2000 : 10000;
  const threats = Object.keys(THREATS);
  let n = 0, seed = 0, fails = 0;
  const archs = {}, errs = {};
  while (n < want) {
    seed++;
    const lvl = 1 + (seed * 7) % 60;
    const unlocked = DISTRICT_ORDER.filter(id => DISTRICTS[id].unlock.level <= lvl);
    const ctx = {
      seed: 'gen' + seed, shiftIndex: seed % 13, riderLevel: lvl, threat: seed % 11 === 0 && lvl >= 60 ? 'overclock:' + (1 + seed % 30) : threats[seed % threats.length],
      heatStars: seed % 6, frameArchetype: ['rental', 'brawler', 'gunner', 'ghost'][seed % 4], districts: unlocked.map(id => ({ id })),
      currentDistrict: unlocked[seed % unlocked.length], danger: {}, contractsDone: seed % 40, flags: [], sites: {}, repMul: () => 1, creditsPct: 0,
    };
    const b = generateBoard(ctx);
    assert(b.cards.length >= 5, `seed ${seed}: board has ${b.cards.length} cards`);
    for (const m of b.cards) {
      n++;
      archs[m.archetype] = (archs[m.archetype] || 0) + 1;
      const v = validateMission(m);
      if (!v.ok) { for (const e of v.errors) errs[`${m.archetype}: ${e}`] = (errs[`${m.archetype}: ${e}`] || 0) + 1; continue; }
      for (const e of [...m.enemies, ...(m.twist?.enemies || [])]) for (const u of e.units) { enemyDef(u.defId); assert(Number.isFinite(u.level) && u.level >= 1, 'unit level'); }
      if (m.target?.defId) enemyDef(m.target.defId);
      assert(m.payout.credits > 0 && m.payout.xp > 0, 'payout');
      // run it through the real state machine
      if (n % (QUICK ? 4 : 2) === 0) {
        S.contract = null;
        S.board = { shift: S.shiftIndex, reroll: 0, cards: [m], story: null };
        S.player.level = lvl;
        const acc = g.acceptContract(m.id);
        assert(acc.ok, 'accept ' + acc.reason);
        const r = playThrough(g);
        if (r.failed) fails++;
        else assert(r.ok && r.credits >= 0 && r.xp >= 0, 'finish');
      }
    }
  }
  const errList = Object.entries(errs);
  assert(!errList.length, 'invalid missions:\n       ' + errList.slice(0, 12).map(([k, v]) => `${v}× ${k}`).join('\n       '));
  assert(fails === 0, `${fails} contracts failed on the happy path`);
  assert(Object.keys(archs).length >= 12, 'only ' + Object.keys(archs).length + ' archetypes seen');
});
test('mission level follows rider level, threat and district caps', () => {
  const ctx = { riderLevel: 30, threat: 'tense', danger: {} };
  const r = createRng('ml');
  assert(missionLevel(ctx, 'street', 'aurum_plaza', r) <= DISTRICTS.aurum_plaza.maxLvl + 5, 'aurum cap');
  const l = missionLevel({ ...ctx, threat: 'lethal' }, 'elite', 'spine', r);
  assert(l >= 30 + 4, 'lethal elite offset');
});

console.log('story');
test(`all ${STORY_MISSIONS.length} story missions build, validate and play in order`, () => {
  assert(STORY_MISSIONS.length === 30, 'expected 30 story missions');
  const g = newGame(21);
  const S = g.state;
  for (const def of STORY_MISSIONS) {
    const m = buildStoryMission(def.id, { seed: 'story-test', riderLevel: def.gate, threat: 'tense', districts: [{ id: def.district }], currentDistrict: def.district, danger: {}, flags: [], sites: {}, repMul: () => 1 });
    assert(m, `${def.id} did not build`);
    const v = validateMission(m);
    assert(v.ok, `${def.id}: ${v.errors.join('; ')}`);
    if (def.boss) assert(m.boss?.defId === def.boss && m.steps.some(s => s.target === 'boss'), `${def.id}: boss step`);
    // play it for real: set the level to the gate and take the board's story card
    S.player.level = Math.max(S.player.level, def.gate);
    S.contract = null;
    g.refreshBoard();
    const card = g.board().story;
    assert(card?.story?.id === def.id, `board story card is ${card?.story?.id}, expected ${def.id}`);
    assert(g.acceptContract(card.id).ok, 'accept ' + def.id);
    const r = playThrough(g);
    assert(r.ok && r.story?.id === def.id, `${def.id} did not complete`);
  }
  assert(S.story.mission === 'endgame', 'story did not reach endgame: ' + S.story.mission);
  assert(S.districts.unlocked.includes('landfall'), 'landfall not unlocked');
  assert(S.stash.some(i => i.heirCore), 'no Heir Core');
});

console.log('game state');
test('first contract gives level 2; frames, Mk gates, homes, broker, overclock', () => {
  const g = newGame(5); const S = g.state;
  g.acceptContract(g.board().story.id); playThrough(g);
  assert(S.player.level === 2, 'level after A1-M1 is ' + S.player.level);
  assert(g.buyFrame('brawler').reason === 'level', 'frame before level 5');
  S.player.level = 5; g.addCredits(5000);
  const r = g.buyFrame('brawler');
  assert(r.ok && r.price === 1500 && g.activeFrame().frameId === 'brawler', 'buy brawler');
  assert(g.returnRental().ok && !S.frames.some(f => f.rental), 'return rental');
  assert(g.upgradeMk(g.activeFrame().uid).reason === 'gate', 'Mk II gate');
  assert(g.buyMaterial('flux', 1).reason === 'locked', 'broker before 15');
  S.player.level = 15; g.addCredits(1e6);
  const p1 = g.brokerPrice('flux'); assert(g.buyMaterial('flux', 3).ok && S.materials.flux === 3, 'broker buy');
  assert(g.brokerPrice('flux') > p1, 'broker price rises within a shift');
  assert(g.nextGoal(), 'next goal chip empty');
  S.player.level = 59; S.player.xp = 0; g.giveXp(xpNext(59) + 10, 'test');
  assert(S.player.level === 60 && S.overclock.unlocked === 1, 'overclock unlock at 60');
  assert(g.setThreat('overclock:1').ok, 'set overclock 1');
  assert(!g.setThreat('overclock:2').ok, 'overclock 2 should be locked');
  const el = g.board().cards.find(c => c.grade === 'elite');
  assert(el, 'no elite card in overclock');
  g.acceptContract(el.id); playThrough(g);
  assert(S.overclock.unlocked === 2, 'elite clear did not unlock overclock 2');
});
test('combat: player hits, enemies hit back, civilians are immune, kills pay', () => {
  const g = newGame(8);
  const p = g.playerCombatant();
  const e = g.spawnEnemy({ defId: 'knuckle', level: 1 });
  let n = 0; while (e.alive && n < 40) g.hit(p, e, p.skills.attack, { comboIndex: n++ });
  assert(!e.alive && n > 1 && n < 20, `knuckle died in ${n} hits`);
  const out = g.kill(e);
  assert(out.xp > 0, 'kill xp');
  assert(g.kill(e) === null, 'double reward');
  const civ = { ...g.spawnEnemy({ defId: 'knuckle', level: 1 }), faction: 'civilians' };
  assert(g.hit(p, civ, p.skills.attack).immune, 'civilian harmed (D15)');
  const hp = p.hp; g.hit(e.alive ? e : g.spawnEnemy({ defId: 'knuckle', level: 1 }), p, { base: 1, kind: 'melee' });
  assert(p.hp < hp, 'enemy did no damage');
});
test('ui_adapt shapes', () => {
  const g = newGame(9);
  const cfg = uiConfig();
  assert(cfg.rarities.length === 7, 'ui config rarities');
  const b = toUiBoard(g); assert(b.cards?.length || b.contracts?.length || Array.isArray(b), 'board shape');
  const w = toUiWarehouse(g); assert(w, 'warehouse shape');
  const it = toUiItem(rollItem(createRng('u'), { ilvl: 5 })); assert(it.name && it.rarity, 'item shape');
  assert(toUiContract(g.board().cards[0]).title, 'contract shape');
  g.acceptContract(g.board().story.id); const out = playThrough(g);
  assert(toUiComplete(out, g), 'complete shape');
});

console.log('P2a');
test('frame kits: every frame skill has a kind the runtime casts; sync-5 mods patch a real skill', () => {
  const KINDS = ['melee', 'ranged', 'self', 'distract', 'aoe', 'dash', 'cone', 'line', 'summon', 'blink', 'hack'];
  for (const f of Object.values(FRAMES)) for (const [slot, id] of Object.entries(f.skills)) {
    if (slot === 'heir') continue;
    assert(SKILLS[id], `${f.id} ${slot} ${id} missing`);
    assert(KINDS.includes(SKILLS[id].kind), `${id} kind ${SKILLS[id].kind}`);
  }
  for (const [fid, ranks] of Object.entries(SYNC_MODS)) for (const r of ranks) for (const o of r.options) assert(Object.values(FRAMES[fid].skills).includes(o.skill), `${fid} mod ${o.id} → ${o.skill}`);
});
test('buy, swap, Mk gate and sync mod: prices 1,500 / 12,000 / 50,000, A1-M4 discount 30%', () => {
  const g = newGame(11);
  while (g.state.player.level < 5) g.giveXp(200);
  assert(g.grantFrameDiscount().ok && g.framePrice() === 1050, 'discount price ' + g.framePrice());
  g.addCredits(200000);
  const prices = ['brawler', 'gunner', 'ghost'].map(k => { const r = g.buyFrame(k); assert(r.ok, 'buy ' + k + ' ' + r.reason); return r.price; });
  eq(prices, [1050, 12000, 50000], 'licence prices');
  const b = g.state.frames.find(f => f.frameId === 'brawler');
  assert(g.swapFrame(b.uid).ok && g.activeFrame().archetype === 'brawler', 'swap to brawler');
  assert(!g.swapFrame(g.state.frames.find(f => f.frameId === 'gunner').uid, { inCombat: true }).ok, 'no swap in combat');
  assert(g.upgradeMk(b.uid).reason === 'gate', 'Mk II gated by level 10 + sync 4');
  b.sync = 5;
  assert(g.chooseSyncMod(b.uid, 5, 'aftershock').ok && g.frameSkills(b).s1.echo, 'sync 5 mod patches Ground Slam');
});
test('P2a board scope: only runnable archetypes/twists; Act 1 story cap', () => {
  const g = newGame(12);
  g.setScope({ archetypes: P2A_ARCH, twists: P2A_TWISTS });
  g.storyActCap = 1;
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    while (g.state.player.level < 2 + (i % 12)) g.giveXp(300);
    g.state.shiftIndex++;
    for (const c of g.refreshBoard().cards) { seen.add(c.archetype); assert(P2A_ARCH.includes(c.archetype), 'archetype ' + c.archetype); if (c.twist) assert(P2A_TWISTS.includes(c.twist.id), 'twist ' + c.twist.id); }
  }
  for (const a of ['bounty', 'escort', 'sabotage', 'hack']) assert(seen.has(a), 'never rolled ' + a);
  g.state.story.done = ['a1_m1', 'a1_m2', 'a1_m3', 'a1_m4', 'a1_m5']; g.state.story.mission = 'a2_m1';
  assert(!g.storyCard(), 'Act 2 card hidden under the cap');
});
test('forced contracts: bounty/escort/sabotage/hack with T2/T3/T9 and every P2a modifier validate and complete', () => {
  const g = newGame(13);
  while (g.state.player.level < 12) g.giveXp(500);
  const combos = [['bounty', 'T2', ['fragile']], ['bounty', 'T9', ['watched']], ['escort', 'T9', ['vip']], ['sabotage', 'T3', ['collateral', 'reinforced']], ['hack', null, ['watched']], ['retrieve', 'T3', ['fragile']], ['courier', 'T9', ['reinforced']]];
  for (const [a, tw, mods] of combos) {
    const m = g.makeContract({ archetype: a, grade: a === 'sabotage' ? 'pro' : 'street', twist: tw, modifiers: mods, seed: a.length });
    assert(m, `no ${a} ${tw}`);
    const v = g.validateMission(m); assert(v.ok, `${a} ${tw}: ${v.errors.join('; ')}`);
    assert(g.acceptContract(m.id).ok, 'accept ' + a);
    // payout twists (T9) fire at finish, like js/game/runner.js finish()
    if (tw === 'T9') { while (!g.completeStep({}).done); g.fireTwist(); }
    const out = tw === 'T9' ? g.finishContract({ time: m.parTime }) : playThrough(g);
    assert(out?.ok !== false && !g.state.contract, `${a} ${tw} did not complete`);
    if (tw === 'T9') assert(out.stiffed && g.board().cards[0].id.endsWith('_collect'), 'T9 adds a Collect card');
  }
});
test('Heat: forceHeat holds the star, decays one star per 3 min, reaches 5', () => {
  const g = newGame(14);
  const stars = () => g.hud().heatStars ?? Math.ceil(g.state.factions.heat - 1e-6);
  g.forceHeat(3);
  g.tick(1);
  assert(stars() === 3, 'still 3 stars after 1 s: ' + g.state.factions.heat);
  g.tick(181);
  assert(stars() === 2, '2 stars after 3 min');
  g.forceHeat(5); g.tick(1); assert(stars() === 5, '5 stars');
  g.tick(5 * 181); assert(stars() === 0, 'cold after 15 min');
});
test('P2 pacing (bot, Tense): Act 1 in 60-100 min, first frame 45-75 min (median of 6 seeds)', () => {
  const act = [], frame = [];
  for (const seed of [1, 2, 3, 4, 5, 6]) { const r = runBalance({ hours: 2.2, seed, quiet: true, act1: true }); act.push(r.milestones.story_a1_m5 / 60); frame.push(r.milestones.frame1 / 60); }
  const med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  console.log(`       Act 1 min: ${act.map(Math.round).join(' ')} · first frame min: ${frame.map(Math.round).join(' ')}`);
  assert(med(act) >= 60 && med(act) <= 100, 'Act 1 median ' + med(act));
  assert(med(frame) >= 45 && med(frame) <= 75, 'first frame median ' + med(frame));
  assert(act.every(x => x >= 55 && x <= 110), 'Act 1 outlier');
});

console.log('P3');
test('P3: 16 non-heist archetypes build and validate in Aurum, Terraces and the Arcology', () => {
  const g = newGame(20);
  for (const d of ['aurum_plaza', 'terraces', 'arcology']) {
    g.state.districts.unlocked.push(d); g.state.districts.current = d;
    for (const a of P2A_ARCH) for (let k = 0; k < 4; k++) {
      const m = g.makeContract({ archetype: a, grade: 'street', seed: k + 1 });
      assert(m, `${a} in ${d} failed to build`);
      const v = validateMission(m, sitesFor(d));
      assert(v.ok, `${a} ${d}: ${v.errors.join('; ')}`);
    }
  }
  assert(P2A_ARCH.length === 16 && !P2A_ARCH.includes('heist'), 'scope is the 16 non-heist archetypes');
});
test('P3: rep tiers price the vendors (Nexus) and repairs (Concord); rivals move opposite', () => {
  const g = newGame(12);
  const base = g.framePrice();
  g.state.factions.rep.nexus = 55;
  assert(g.framePrice() === Math.round(base * 0.96), 'trusted Nexus −4% on the licence');
  g.state.factions.rep.nexus = -70;
  assert(g.framePrice() === Math.round(base * 1.1), 'hated Nexus +10%');
  assert(g.repairMul() === 1, 'no repair discount at Neutral Concord');
  g.state.factions.rep.concord = 30;
  assert(g.repairMul() === 0.75, 'Concord Friendly: repairs −25%');
  const w = toUiWarehouse(g);
  assert(w.market.standing.length >= 4 && w.market.standing.every(r => r.tier), 'standing list in the market view');
});
test('P3: Crackdown at danger 8 posts 3 champion bounties for 2 shifts', () => {
  const g = newGame(12);
  g.state.districts.danger.aurum_plaza = 8;
  g.checkCrackdown('aurum_plaza');
  const cards = g.board().cards.filter(c => c.badge === 'Crackdown');
  assert(cards.length === 3 && cards.every(c => c.target.rank === 'champion'), 'three champion targets');
  for (let i = 0; i < 2; i++) { g.state.shiftClock = 1e6; g.tick(0); }
  assert(!g.state.districts.crackdown, 'ends after 2 shifts');
});
test('P3: Act 2 story missions build and validate (fallback and real site ids)', () => {
  for (const id of ['a2_m1', 'a2_m2', 'a2_m3', 'a2_m4', 'a2_m5']) {
    const m = buildStoryMission(id, { seed: '1', shiftIndex: 0, riderLevel: 12, threat: 'tense', districts: [], currentDistrict: 'aurum_plaza', flags: [], sites: {}, contractsDone: 9 });
    const v = validateMission(m, sitesFor(m.district));
    assert(v.ok, `${id}: ${v.errors.join('; ')}`);
  }
  const real = [{ id: 'vt_memorial_garden', tag: 'garden', x: -18, z: -8, r: 10 }, { id: 'vt_npc_fenn', tag: 'npc', x: -39, z: -8, r: 3 }, { id: 'vt_park_a', tag: 'park', x: 0, z: 10, r: 4 }, { id: 'vt_edge', tag: 'spawn_edge', x: 40, z: 40, r: 4 }];
  const m = buildStoryMission('a2_m1', { seed: '1', shiftIndex: 0, riderLevel: 9, threat: 'tense', districts: [], currentDistrict: 'terraces', flags: [], sites: { terraces: real }, contractsDone: 9 });
  assert(m.steps[0].site === 'vt_memorial_garden' && m.steps[1].path.at(-1) === 'vt_npc_fenn', 'named places win: ' + JSON.stringify(m.steps.map(s => s.site || s.path)));
});

test('P5: Act 5–6 story missions build and validate', () => {
  for (const m0 of STORY_MISSIONS.filter(m => m.act >= 5)) {
    const m = buildStoryMission(m0.id, { seed: '1', shiftIndex: 0, riderLevel: m0.gate, threat: 'tense', districts: [], currentDistrict: m0.district, flags: [], sites: {}, contractsDone: 9 });
    const v = validateMission(m, sitesFor(m.district));
    assert(v.ok, `${m0.id}: ${v.errors.join('; ')}`);
    assert(m0.steps, `${m0.id} is hand-staged`);
  }
});
test('P5: whole story through the sim: Heir Core, heirlooms, ending + irisFate persist, family tree complete, Nightmare', () => {
  const store = createSaveStore(memoryStorage());
  const g = createGame({ seed: 5, store }); g.noAutosave = true;
  g.giveXp(5000, 'test'); g.addCredits(5000, 'test'); g.buyFrame('gunner');
  let guard = 0;
  while (g.state.story.mission !== 'endgame' && guard++ < 40) {
    const id = g.state.story.mission, def = STORY_MISSIONS.find(m => m.id === id);
    while (g.state.player.level < def.gate) g.giveXp(xpNext(g.state.player.level), 'test');
    g.refreshBoard();
    const card = g.storyCard(); assert(card, 'story card for ' + id);
    g.board().story = card;
    assert(g.acceptContract(card.id).ok, 'accept ' + id);
    for (let k = 0; k < 40 && g.state.contract; k++) {
      const s = g.currentStep();
      if (!s) break;
      const r = g.completeStep(s.type === 'choose' ? { choice: s.choiceKey === 'ending' || s.choiceKey === 'irisFate' ? 1 : 0 } : {});
      if (r.done) break;
    }
    const out = g.finishContract({});
    assert(out.ok, 'finish ' + id);
  }
  const S = g.state;
  eq(S.story.mission, 'endgame', 'story ends');
  const hc = S.stash.find(i => i.heirCore);
  assert(hc && hc.equippedOn, 'heir core equipped');
  assert(g.playerCombatant().skills.heir?.id === 'g_starfall', 'Gunner gets Starfall: ' + Object.keys(g.playerCombatant().skills));
  const hl = S.stash.filter(i => i.rarity === 'heirloom' && i.set);
  assert(hl.length >= 4 && hl.filter(i => i.set === 'iris_lens').length === 3 && hl.some(i => i.set === 'lyras_wake'), 'heirlooms: ' + hl.map(i => i.baseId));
  eq([S.story.choices.ending, S.story.choices.irisFate], ['keep', 'frame'], 'choices');
  g.save();
  const g2 = loadGame({ store });
  eq([g2.state.story.choices.ending, g2.state.story.choices.irisFate], ['keep', 'frame'], 'choices survive a reload');
  const cx = g2.codex();
  const open = cx.people.filter(p => p.state !== 'complete').map(p => p.id + ':' + p.state);
  eq(open, [], 'every family-tree node complete');
  assert(cx.places.every(p => p.revealed), 'places revealed');
  while (g2.state.player.level < 40) g2.giveXp(xpNext(g2.state.player.level), 'test');
  assert(g2.threatsUnlocked().includes('nightmare'), 'Nightmare unlocked at 40');
  assert(g2.setThreat('nightmare').ok, 'set Nightmare');
  g2.refreshBoard();
  for (const c of g2.board().cards) { const v = validateMission(c, sitesFor(c.district)); assert(v.ok, c.id + ' ' + v.errors); assert(c.threat === 'nightmare', 'card threat ' + c.threat); }
});

// ---- P6 endless -----------------------------------------------------------------------------------------------------
function playStory(g, until = 'endgame', choice = 1) {
  let guard = 0;
  while (g.state.story.mission !== until && guard++ < 40) {
    const id = g.state.story.mission, def = STORY_MISSIONS.find(m => m.id === id);
    while (g.state.player.level < def.gate) g.giveXp(xpNext(g.state.player.level), 'test');
    g.refreshBoard();
    const card = g.storyCard(); assert(card, 'story card for ' + id);
    g.board().story = card;
    assert(g.acceptContract(card.id).ok, 'accept ' + id);
    for (let k = 0; k < 40 && g.state.contract; k++) { const s = g.currentStep(); if (!s) break; if (g.completeStep(s.type === 'choose' ? { choice } : {}).done) break; }
    assert(g.finishContract({}).ok, 'finish ' + id);
  }
}
function finishCard(g, card) {
  assert(g.acceptContract(card.id).ok, 'accept ' + card.id);
  for (let k = 0; k < 40 && g.state.contract; k++) { const s = g.currentStep(); if (!s) break; if (g.completeStep({}).done) break; }
  return g.finishContract({});
}
test('P6: Voice Hunts, Overclock, Legacy and a Gen 2 Succession end to end (save/reload at each stage)', () => {
  const store = createSaveStore(memoryStorage());
  let g = createGame({ seed: 11, store }); g.noAutosave = true;
  g.giveXp(5000, 'test'); g.addCredits(5000, 'test'); g.buyFrame('brawler');
  playStory(g);
  const S0 = g.state;
  assert(S0.voices.open && S0.voices.hunt, 'the finale opens the Voice Hunts');
  assert(S0.districts.unlocked.includes('landfall'), 'Verdance Landfall unlocked');
  const vc = g.board().cards.find(c => c.voiceHunt);
  assert(vc && vc.target.defId === 'voice' && vc.target.rank === 'boss' && validateMission(vc, sitesFor(vc.district)).ok, 'voice card on the board: ' + JSON.stringify(vc?.target));
  const out = finishCard(g, vc);
  assert(out.voice && out.items.some(i => i.powers.includes('voice_' + vc.voiceHunt)), 'the Voice drops its unique relic');
  assert(!g.board().cards.some(c => c.voiceHunt), 'caught: no hunt until a week passes');
  for (let i = 0; i < 7 * 24 * 60 / 5; i++) g.tick(5 * 60 / 60);
  assert(g.state.voices.hunt && g.state.voices.hunt.id !== vc.voiceHunt, 'the next Voice surfaces after 7 shifts');
  // the random relic pool never rolls a Voice relic
  const r = createRng('vr'); for (let i = 0; i < 400; i++) assert(!rollItem(r, { ilvl: 50, rarity: 'relic' }).powers[0].startsWith('voice_'), 'no voice relics in the pool');
  g.save(); g = loadGame({ store }); g.noAutosave = true;
  // level 60 → Overclock I, an Elite clear unlocks II
  while (g.state.player.level < 60) g.giveXp(xpNext(g.state.player.level), 'test');
  eq(g.state.overclock.unlocked, 1, 'Overclock I at 60');
  assert(g.setThreat('overclock:1').ok && !g.setThreat('overclock:3').ok, 'only unlocked tiers');
  const oc = g.board().cards;
  assert(oc.every(c => c.threat === 'overclock:1' && (c.voiceHunt || c.level === 66)), 'Overclock I cards at level 66: ' + oc.map(c => c.level));
  const el = oc.find(c => c.grade === 'elite' && !c.voiceHunt) || g.makeContract({ archetype: 'bounty', grade: 'elite' });
  assert(finishCard(g, el).overclockUnlocked === 2, 'an Elite clear unlocks Overclock II');
  // Legacy: 20 points → board ranks, Heir Core rank 2
  assert(!g.successionState().ok, 'no Succession before Legacy 20');
  g.giveXp(20 * LEGACY_XP, 'test');
  const P = g.state.player;
  assert(P.legacyPoints >= 20 && P.legacyGen === P.legacyPoints && g.heirRank() === Math.floor(P.legacyEver / 10) && g.heirRank() >= 2, 'legacy points, gen, heir rank');
  const heirBefore = g.frameStats().heirPct;
  assert(Math.abs(heirBefore - 0.05 * g.heirRank()) < 1e-9, 'Heir rank = +5% Heir Protocol each: ' + heirBefore);
  const dmg0 = g.frameStats().dmgPct;
  for (let i = 0; i < 5; i++) assert(g.spendLegacy('dmg').ok, 'spend');
  assert(Math.abs(g.frameStats().dmgPct - dmg0 - 0.05) < 1e-9, 'legacy damage +5%');
  g.addCredits(400000, 'test');
  g.save(); g = loadGame({ store }); g.noAutosave = true;
  // Succession: Gen 2
  const st = g.successionState();
  assert(st.ok && st.heirlooms.length >= 1, 'Succession available with an heirloom to hand down');
  const hlUid = st.heirlooms[0].uid, stash0 = g.state.stash.length, board0 = { ...g.state.player.legacyBoard };
  const res = g.succession('Robin', hlUid);
  assert(res.ok && res.duty > 0, 'succession ok with estate duty');
  const S = g.state;
  eq([S.player.generation, S.player.name, S.player.level, S.player.legacyGen, S.credits], [2, 'Robin', 1, 0, 50000], 'the heir starts over');
  eq(S.player.legacyBoard, board0, 'Legacy board kept');
  eq(S.stash.length, stash0, 'stash kept');
  assert(S.story.echo && S.story.mission === STORY_MISSIONS[0].id && S.story.clues.length > 0, 'the story restarts as an Echo run, codex kept');
  eq(S.districts.unlocked, ['aurum_plaza'], 'districts re-open with the Echo story');
  const hl = g.itemByUid(hlUid);
  eq([hl.maxTuneBonus, hl.grows, hl.ilvl, hl.reqLevel], [1, true, 3, 1], 'handed-down heirloom: +11 cap, grows with the heir');
  const hc = S.stash.find(i => i.heirCore);
  eq([hc.ilvl, !!hc.equippedOn], [1, true], 'Heir Core re-levels to the heir and stays on');
  assert(S.frames.every(f => Object.values(f.equipped).every(u => !u || g.itemByUid(u).reqLevel <= 1)), 'nothing the heir cannot wear stays equipped');
  assert(!g.successionState().ok, 'Gen 2 must earn its own Legacy 20');
  const cx = g.codex();
  assert(cx.people.some(p => p.name === 'Robin' && p.role === 'Generation 2'), 'family tree grows');
  eq(g.giveXp(100, 'test'), 115, 'Gen 2: +15% XP');
  assert(Math.abs(g.lootQuality() - 0.1 - (g.frameStats().lootLuck || 0)) < 1e-9, 'Gen 2: +10% loot quality ' + g.lootQuality());
  for (const c of g.board().cards) { assert(validateMission(c, sitesFor(c.district)).ok, 'gen 2 card'); assert(c.level <= 6, 'gen 2 cards level to the heir: ' + c.level); }
  // the Echo run plays: A1-M1 → level 2; the heirloom grows
  const card = g.storyCard(); g.board().story = card;
  assert(finishCard(g, card).ok && S.player.level >= 2, 'Echo A1-M1 completes');
  assert(hl.ilvl === S.player.level + 2, 'heirloom grew to ' + hl.ilvl);
  g.save();
  const g2 = loadGame({ store });
  eq([g2.state.player.generation, g2.state.player.heirs.length, g2.state.story.echo, g2.state.voices.caught.length], [2, 1, true, 1], 'Gen 2 survives a reload');
});
test('P6: v2 saves migrate (Legacy ever/gen, Voice Hunts open after the finale), export/import round trip', () => {
  const g = newGame(3);
  g.state.player.legacyBoard = { dmg: 4 }; g.state.player.legacyPoints = 3;
  delete g.state.player.legacyEver; delete g.state.player.legacyGen; delete g.state.voices;
  const data = JSON.parse(JSON.stringify(g.state)); data.v = 2;
  const m = migrate(data);
  eq([m.v, m.player.legacyEver, m.player.legacyGen, m.voices.open], [SAVE_VERSION, 7, 7, false], 'migrated');
  const store = createSaveStore(memoryStorage());
  const text = store.exportText(g.state);
  const back = store.importText(text);
  eq(back.player.name, g.state.player.name, 'round trip');
  let threw = false; try { store.importText(text.replace('"sum":', '"sum":1')); } catch { threw = true; }
  assert(threw, 'a tampered export is refused');
});

test('P7: a wreck drops Heat a star, on and off the story', () => {
  const g = newGame(5);
  g.state.factions.heat = 3.6;
  const r = g.playerWrecked();
  assert(r.heatDrop, 'heat dropped');
  eq(Math.ceil(g.state.factions.heat - 1e-6), 3, '4★ → 3★');
  g.state.factions.heat = 0;
  eq(g.playerWrecked().heatDrop, false, 'no heat, no drop');
  const b = g.board(); g.acceptContract(b.story.id);
  g.state.factions.heat = 3;
  g.playerWrecked();
  eq(g.state.factions.heat, 2, 'story contract: 3★ → 2★');
});

test('P8: every human speaker has a veil; only Mara\'s closing call unveils; Veils lore opens at A6-M4', () => {
  for (const [id, sp] of Object.entries(SPEAKERS)) if (sp.portrait?.kind === 'human') assert(VEILS[sp.portrait.veil], `${id} has a veil`);
  const unv = Object.values(SCRIPTS).flat().filter((b) => b.unveil);
  eq(unv.map((b) => b.speaker + ':' + b.trigger), ['mara:closing', 'mara:closing'], 'unveil beats');
  assert(UNVEILED.mara, 'Mara has a portrait');
  const st = newStoryState();
  const at = (s) => codexView(s).places.find((p) => p.id === 'veils');
  assert(at(st) && !at(st).revealed, 'veils lore visible, not deepened');
  st.done.push('a6_m4');
  assert(at(st).revealed, 'revealed after Walk as Yourself');
});

test('Sandbox: own slot, no story card, owned base frame without fees, level-gated districts, Concord restriction', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store });
  story.save();
  const storyText = store.storage.getItem(SAVE_PREFIX + 'main');
  const g = createGame({ seed: 4, store, mode: 'sandbox', name: 'Ash', pronouns: 'she' });
  eq(g.mode, 'sandbox', 'mode');
  eq(g.board().story, null, 'no story card');
  eq(g.storyCard(), null, 'storyCard null');
  const f = g.activeFrame();
  assert(f.base && f.rental && f.name === 'Base Frame', 'base frame');
  eq(g.state.credits, 500, 'purse');
  eq(g.hud().surcharge, null, 'no surcharge chip');
  g.state.shiftClock = 24 * 60; g.tick(0);
  eq(g.state.credits, 500, 'no shift fee');
  eq(g.state.rentalDebt, 0, 'no debt');
  eq(g.state.districts.unlocked, ['aurum_plaza'], 'level 1: Aurum only');
  g.giveXp(1e7, 'test');
  assert(g.state.player.level >= 50, 'levelled');
  for (const id of ['brightline', 'terraces', 'arcology', 'portside', 'stacks', 'spine']) assert(g.state.districts.unlocked.includes(id), id + ' open by level');
  for (const id of ['hullside', 'meridian', 'helm', 'landfall']) { assert(!g.state.districts.unlocked.includes(id), id + ' restricted'); assert(g.districtLock(id)?.concord, id + ' concord lock'); eq(g.unlockDistrict(id), false, id + ' unlock refused'); }
  g.setStoryClear(true);
  assert(g.state.districts.unlocked.includes('landfall'), 'story finished: restricted open');
  g.setStoryClear(false);
  assert(!g.state.districts.unlocked.includes('hullside'), 'relocked');
  const b = g.board(); g.acceptContract(b.cards[0].id); playThrough(g);
  eq(g.state.story.renewalDays, newStoryState().renewalDays, 'no renewal countdown');
  g.save();
  eq(store.storage.getItem(SAVE_PREFIX + 'main'), storyText, 'story save untouched');
  assert(store.has('sandbox'), 'sandbox slot written');
  const back = loadGame({ store, slot: 'sandbox' });
  eq(back.mode, 'sandbox', 'reloads as sandbox');
  eq(back.state.sandbox.pronouns, 'she', 'pronouns kept');
  eq(back.state.player.name, 'Ash', 'name kept');
  eq(loadGame({ store }).mode, 'story', 'main slot is still story');
});

test('Sandbox clock, rent and Unlink: Day 1 08:00, nights consumed, rent then debt, unlink advances time, S1 saves migrate', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store }); story.save();
  const storyText = store.storage.getItem(SAVE_PREFIX + 'main');
  const g = createGame({ seed: 5, store, mode: 'sandbox' }); g.noAutosave = true;
  eq(g.sandboxClock().label, 'Day 1 · 08:00', 'start');
  eq(story.sandboxClock(), null, 'no clock in story');
  eq(story.hud().clock, null, 'story hud has no clock');
  g.tick(40 * GAME_MIN);
  eq(g.sandboxClock().hhmm, '08:40', 'one second of play = one game minute');
  eq(g.hud().clock, 'Day 1 · 08:40', 'hud clock');
  const m = unlinkMinutes('aurum_plaza', 60);
  assert(m > 20 && m < 50, 'aurum unlink ' + m);
  assert(unlinkMinutes('stacks', 10) < unlinkMinutes('portside', 10) && unlinkMinutes('portside', 10) < m, 'farther from the Stacks = longer');
  eq(unlinkMinutes('home'), 0, 'already home');
  const u = g.unlink('aurum_plaza', m);
  assert(u.ok && g.state.sandbox.home && g.state.sandbox.from === 'aurum_plaza', 'unlinked home');
  eq(g.sandboxClock().minute, 8 * 60 + 40 + m, 'clock advanced by travel time');
  eq(g.hud().district, 'Lullaby Rest', 'district label at home');
  const c0 = g.state.credits;
  for (let i = 0; i < 7; i++) { const s = g.sleep(); assert(s.ok && s.nights === 1, 'sleep ' + i); }
  eq(g.sandboxClock().label, 'Day 8 · 07:00', 'woke on day 8');
  eq(g.state.sandbox.nightsPrepaid, 0, 'prepaid used up');
  eq(g.state.credits, c0, 'prepaid nights are free');
  g.sleep();
  eq(g.state.credits, c0 - SANDBOX_RENT, 'rent charged after the prepaid nights');
  g.state.credits = 10;
  g.advanceMinutes(24 * 60);
  eq(g.state.credits, 0, 'paid what it could');
  eq(g.state.sandbox.rentDebt, SANDBOX_RENT - 10, 'rest becomes debt');
  eq(g.hud().rentDebt, SANDBOX_RENT - 10, 'debt on the hud');
  g.state.credits = 500; g.sleep();
  eq(g.state.sandbox.rentDebt, 0, 'debt cleared on the next night');
  eq(g.state.credits, 500 - SANDBOX_RENT * 2 + 10, 'debt + rent paid');
  g.leaveHome(); assert(!g.state.sandbox.home, 'left home');
  const b = g.board(); g.acceptContract(b.cards[0].id);
  eq(g.unlink('aurum_plaza', 10).ok, false, 'no unlink mid-contract');
  eq(g.sleep().ok, false, 'no sleep mid-contract');
  g.abandonContract?.();
  g.state.sandbox.home = true; g.state.contract = null; g.save();
  const back = loadGame({ store, slot: 'sandbox' });
  eq(back.sandboxClock().label, g.sandboxClock().label, 'clock survives reload');
  assert(back.state.sandbox.home, 'home survives reload');
  // an S1 save (no clock fields) starts Day 1 08:00 with its nights intact
  const old = JSON.parse(JSON.stringify(back.state));
  for (const k of ['dayBase', 'rentDebt', 'unlinkAsk', 'home', 'from']) delete old.sandbox[k];
  old.shiftIndex = 9; old.shiftClock = 777; old.sandbox.nightsPrepaid = 7;
  const mig = createGame({ state: old, store: createSaveStore(memoryStorage()) });
  eq(mig.sandboxClock().label, 'Day 1 · 08:00', 'migrated clock');
  eq([mig.state.sandbox.nightsPrepaid, mig.state.sandbox.rentDebt, mig.state.sandbox.unlinkAsk, mig.state.sandbox.home], [7, 0, true, false], 'migrated fields');
  eq(store.storage.getItem(SAVE_PREFIX + 'main'), storyText, 'story save untouched');
});

test('Sandbox room: buy upgrades (persist across reload), move tiers (deposit once, refund nights, rent per tier), story has no room', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store });
  eq(story.roomState(), null, 'no room in story');
  eq(story.buyRoomItem('rug').ok, false, 'story cannot buy room items');
  eq(story.moveRoom('studio').ok, false, 'story cannot move');
  const g = createGame({ seed: 8, store, mode: 'sandbox' }); g.noAutosave = true;
  assert(ROOM_ITEMS.length >= 8 && new Set(ROOM_ITEMS.map((i) => i.slot)).size >= 6, 'catalogue size');
  const r0 = g.roomState();
  eq([r0.tier, r0.rent, r0.items.filter((i) => i.owned).length], ['capsule', SANDBOX_RENT, 0], 'fresh capsule');
  const c0 = g.state.credits;
  for (const id of ['rug', 'pothos', 'strings']) assert(g.buyRoomItem(id).ok, 'buy ' + id);
  eq(g.state.credits, c0 - ['rug', 'pothos', 'strings'].reduce((a, id) => a + ROOM_ITEMS.find((i) => i.id === id).cost, 0), 'paid for items');
  eq(g.buyRoomItem('rug').reason, 'owned', 'no double buy');
  g.state.credits = 10; eq(g.buyRoomItem('aquarium').reason, 'credits', 'too poor'); g.state.credits = 5000;
  assert(g.buyRoomItem('monstera').ok, 'upgrade plant');
  eq(g.roomState().look.plant, 'monstera', 'higher level shows');
  eq(g.moveRoom('studio').reason, 'level', 'studio is level gated');
  g.state.player.level = 6;
  eq(g.moveRoom('capsule').reason, 'here', 'already here');
  const nights = g.state.sandbox.nightsPrepaid, before = g.state.credits;
  const mv = g.moveRoom('studio');
  assert(mv.ok, 'moved to studio');
  eq([mv.deposit, mv.refund], [ROOM_TIER.studio.deposit, nights * SANDBOX_RENT], 'deposit + refund');
  eq(g.state.credits, before - ROOM_TIER.studio.deposit + nights * SANDBOX_RENT, 'credits after move');
  eq(g.state.sandbox.nightsPrepaid, 0, 'nights refunded');
  eq(g.roomState().look, { rug: 'rug', plant: 'monstera', lights: 'strings' }, 'upgrades move with you');
  const c1 = g.state.credits; g.sleep();
  eq(g.state.credits, c1 - ROOM_TIER.studio.rent, 'studio rent');
  eq(g.homeDistrict(), 'stacks', 'studio is in the Stacks');
  assert(g.moveRoom('apartment').ok, 'moved to apartment');
  eq(g.homeDistrict(), 'brightline', 'apartment is in Brightline');
  assert(unlinkMinutes('brightline', 20, 'brightline') < unlinkMinutes('brightline', 20, 'stacks'), 'unlink is short from the home district');
  const c2 = g.state.credits; g.sleep();
  eq(g.state.credits, c2 - ROOM_TIER.apartment.rent, 'apartment rent');
  g.unlink('aurum_plaza', 10); eq(g.hud().district, ROOM_TIER.apartment.label, 'hud label per tier');
  const c3 = g.state.credits; assert(g.moveRoom('studio').ok, 'back to studio');
  eq(g.state.credits, c3, 'no second deposit');
  g.save();
  const back = loadGame({ store, slot: 'sandbox' });
  eq(back.roomState().tier, 'studio', 'tier persists');
  eq(back.state.sandbox.room.owned.sort(), ['monstera', 'pothos', 'rug', 'strings'], 'items persist');
  const old = JSON.parse(JSON.stringify(back.state)); delete old.sandbox.room;
  eq(createGame({ state: old, store: createSaveStore(memoryStorage()) }).roomState().tier, 'capsule', 'S2 saves get a capsule');
});

test('Sandbox rooms S7: loft + penthouse gates, deposits, rent, home districts; story untouched; harness puts them mid/late', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store });
  eq(story.moveRoom('loft').ok, false, 'story cannot move to the loft');
  const g = createGame({ seed: 9, store, mode: 'sandbox' }); g.noAutosave = true;
  eq(g.roomState().tiers.map((t) => t.tier), [1, 2, 3, 4, 5, 6, 7], 'seven tiers');
  const L = ROOM_TIER.loft, P = ROOM_TIER.penthouse;
  assert(L.level > ROOM_TIER.apartment.level && P.level > L.level, 'gates climb');
  assert(L.deposit > ROOM_TIER.apartment.deposit * 3 && P.deposit > L.deposit * 2, 'deposits climb');
  assert(L.rent > ROOM_TIER.apartment.rent && P.rent > L.rent, 'rents climb');
  g.state.credits = 100000; g.state.player.level = L.level - 1;
  eq(g.moveRoom('loft').reason, 'level', 'loft level gate');
  g.state.player.level = L.level;
  eq(g.roomState().tiers.find((t) => t.id === 'penthouse').locked, true, 'penthouse locked at loft level');
  eq(g.moveRoom('penthouse').reason, 'level', 'penthouse level gate');
  g.state.credits = L.deposit - 1; g.state.sandbox.nightsPrepaid = 0;
  eq(g.moveRoom('loft').reason, 'credits', 'loft deposit needed');
  g.state.credits = L.deposit + 500;
  const m = g.moveRoom('loft');
  eq([m.ok, m.deposit, g.state.credits, g.homeDistrict()], [true, L.deposit, 500, 'terraces'], 'moved to the loft');
  const c = g.state.credits; g.sleep(); eq(g.state.credits, c - L.rent, 'loft rent');
  g.state.player.level = P.level; g.state.credits = P.deposit;
  assert(g.moveRoom('penthouse').ok, 'moved to the penthouse');
  eq([g.state.credits, g.homeDistrict()], [0, 'aurum_plaza'], 'penthouse deposit + Aurum home');
  eq(unlinkMinutes('aurum_plaza', 0, g.homeDistrict()), 2, 'unlink from Aurum is a short hop');
  g.unlink('aurum_plaza', 0); eq(g.hud().district, P.label, 'hud label');
  g.state.credits = 0; g.sleep(); eq(g.state.sandbox.rentDebt, P.rent, 'unpaid penthouse rent becomes debt');
  assert(g.moveRoom('loft').ok && g.state.credits === 0, 'moving back costs no second deposit');
  const climb = runBotHarness({ days: 30 }).find((r) => r.name.includes('climbs homes (typical)'));
  const day = (id) => climb.moves.find((x) => x.id === id)?.day;
  assert(day('loft') >= 8 && day('loft') <= 16, 'loft is a mid-game goal (day ' + day('loft') + ')');
  assert(day('penthouse') >= 16 && day('penthouse') <= 28, 'penthouse is a late goal (day ' + day('penthouse') + ')');
});

test('Sandbox bots: buy/upgrade/dock gates, earn on game time, away queue caps Unlink/sleep, breakdowns, no exploit, harness has no runaway', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store }); story.save();
  const storyText = store.storage.getItem(SAVE_PREFIX + 'main');
  eq(story.botsState(), null, 'no bots in story');
  eq(story.buyBot('skitter').ok, false, 'story cannot buy bots');
  eq(story.hud().bots, null, 'story hud has no bot line');
  const g = createGame({ seed: 11, store, mode: 'sandbox' }); g.noAutosave = true;
  eq(g.hud().bots, null, 'no bot line without bots');
  eq(g.buyBot('skitter').reason, 'level', 'skitter is level gated');
  g.state.player.level = 4; g.state.credits = 100;
  eq(g.buyBot('skitter').reason, 'credits', 'too poor');
  eq(g.buyBot('dash').reason, 'level', 'dash gated');
  g.state.credits = 5000;
  const b = g.buyBot('skitter').bot;
  eq(g.state.credits, 5000 - BOT_MODEL.skitter.price, 'paid for the bot');
  assert(g.buyBot('skitter').ok, 'second bot');
  eq(g.buyBot('skitter').reason, 'slots', 'dock holds 2');
  eq(g.upgradeDock().reason, 'level', 'dock gated');
  g.state.player.level = 5; assert(g.upgradeDock().ok, 'dock upgraded'); assert(g.buyBot('skitter').ok, 'third bot');
  g.sellBot(g.botsState().bots[2].uid);
  const c0 = g.state.credits;
  g.tick(600 * GAME_MIN);
  const st = g.botsState();
  assert(st.total.jobs >= 6 && st.total.jobs <= 8, 'two skitters do ~8 jobs in 10 h: ' + st.total.jobs);
  eq(g.state.credits - c0, st.total.cr, 'job pay lands in credits (less repairs)');
  eq(g.hud().bots, st.today.cr, 'hud bot line');
  eq(st.budget, BOT_AWAY_CAP, 'away queue filled by Linked play');
  const up = g.upgradeBot(b.uid, 'spd'); assert(up.ok && up.lv === 1, 'speed upgrade');
  assert(g.botsState().bots[0].jobMin < BOT_MODEL.skitter.job, 'faster jobs');
  g.renameBot(b.uid, 'Biscuit<>'); eq(g.botsState().bots[0].name, 'Biscuit', 'renamed, sanitised');
  // sleep: bots work only the away queue, then idle
  const j0 = g.botsState().total.jobs; g.botsWake();
  g.sleep();
  const w = g.botsWake();
  assert(w && w.worked === BOT_AWAY_CAP && w.min > BOT_AWAY_CAP, 'sleep capped at the away queue ' + JSON.stringify(w));
  assert(g.botsState().total.jobs - j0 <= 6, 'away jobs bounded');
  eq(g.botsWake(), null, 'summary cleared once read');
  // sleep-spam and unlink-spam earn nothing once the queue is spent
  const jobs1 = g.botsState().total.jobs;
  for (let i = 0; i < 5; i++) g.sleep();
  for (let i = 0; i < 20; i++) g.unlink('aurum_plaza', 30);
  eq(g.botsState().total.jobs, jobs1, 'no work without Linked play');
  // breakdowns: an unpayable repair leaves the bot broken until repaired
  g.state.credits = 0;
  g.tick(3000 * GAME_MIN);
  const br = g.botsState();
  assert(br.total.breaks >= 1, 'something broke in 50 h');
  const stuck = br.bots.find((x) => x.unpaid);
  if (stuck) {
    const jobs = stuck.jobs; g.state.credits = 0; g.tick(600 * GAME_MIN);
    eq(g.botsState().bots.find((x) => x.uid === stuck.uid).jobs, jobs, 'broken bot does not work');
    g.state.credits = 1000; assert(g.repairBot(stuck.uid).ok, 'repaired'); eq(g.state.credits, 1000 - BOT_MODEL.skitter.fix[0], 'repair cost');
  }
  g.save();
  const back = loadGame({ store, slot: 'sandbox' });
  eq(back.botsState().bots.map((x) => x.name), g.botsState().bots.map((x) => x.name), 'bots persist');
  const old = JSON.parse(JSON.stringify(back.state)); delete old.sandbox.bots;
  eq(createGame({ state: old, store: createSaveStore(memoryStorage()) }).botsState().bots.length, 0, 'S3 saves get an empty fleet');
  eq(store.storage.getItem(SAVE_PREFIX + 'main'), storyText, 'story save untouched');
  // economy: hand beats bots per minute early; no strategy runs away; exploits earn nothing
  const H = runBotHarness({ days: 10, seed: 1 }), by = (n) => H.find((r) => r.name.startsWith(n));
  for (const r of H.filter((r) => r.name.startsWith('hand + bots'))) {
    for (const x of r.rows) assert(x.botPerMin < x.handPerMin * 0.5, `${r.name} day ${x.day}: bots ${x.botPerMin.toFixed(1)} vs hand ${x.handPerMin.toFixed(1)}`);
  }
  for (const r of H.filter((r) => r.name.startsWith('EXPLOIT'))) eq(r.final.botTotal.jobs, 0, r.name);
  const idle = by('idle 5 maxed');
  assert(Math.max(...idle.rows.map((x) => x.botPerMin)) < 260, 'maxed fleet plateau ' + Math.max(...idle.rows.map((x) => x.botPerMin)));
  assert(by('hand only').final.cr > by('hand + bots, bots first').final.cr, 'bots are an investment, not free money in 10 days');
});

test('Sandbox Socket: taste-feed buffs (buy, hours, effects, game-time expiry, replace/top-up, save/load), booth charging, story untouched', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store }); story.save();
  const storyText = store.storage.getItem(SAVE_PREFIX + 'main');
  eq(story.socketState(), null, 'no Socket in story');
  eq(story.buyFeed('citrus').ok, false, 'story cannot buy feeds');
  eq([story.hud().feed, story.feedFx('xp')], [null, 0], 'story has no buff');
  const g = createGame({ seed: 12, store, mode: 'sandbox' }); g.noAutosave = true;
  eq(g.buyFeed('citrus').reason, 'closed', 'bar shut at 08:00');
  const toMin = (hhmm) => { const now = g.sandboxClock().minute; g.advanceMinutes((hhmm - now + 1440) % 1440); };
  toMin(17 * 60);
  assert(g.socketState().open, 'open at 17:00');
  g.state.credits = 10; eq(g.buyFeed('stew').reason, 'credits', 'too poor'); g.state.credits = 1000;
  const xp0 = g.giveXp(100, 'test');
  const r = g.buyFeed('citrus');
  assert(r.ok && r.price === feedPrice(FEED.citrus, 1), 'bought citrus');
  eq(g.state.credits, 1000 - r.price, 'paid');
  eq(g.giveXp(100, 'test'), Math.round(xp0 * 1.1), '+10% xp');
  assert(/^Citrus Spark · 8h 00m$/.test(g.hud().feed), 'hud chip ' + g.hud().feed);
  g.tick(120 * GAME_MIN);
  assert(/· 6h 00m$/.test(g.hud().feed), 'game time counts down ' + g.hud().feed);
  g.save();
  const back = loadGame({ store, slot: 'sandbox' });
  eq(back.feedInfo().id, 'citrus', 'feed persists');
  assert(Math.abs(back.feedInfo().left - 360) < 1, 'time left persists');
  let ended = null; back.on('feed:end', (p) => { ended = p.id; });
  back.advanceMinutes(361);
  eq([back.feedInfo(), ended, back.feedFx('xp')], [null, 'citrus', 0], 'expires on game time (Unlink/sleep jumps count)');
  toMin(20 * 60);
  assert(g.buyFeed('stew').ok, 'stew');
  const top = g.buyFeed('stew'); assert(top.topped, 'same feed tops up');
  eq(Math.round(g.feedInfo().left), FEED.stew.hours * 60, 'topped to full');
  const rp = g.buyFeed('rain'); eq(rp.replaced?.id, 'stew', 'one at a time: replaces');
  eq(g.feedFx('pay'), 0, 'stew gone');
  const pc = g.playerCombatant();
  const base = createGame({ seed: 12, mode: 'sandbox', store: createSaveStore(memoryStorage()) }).playerCombatant().stats.energyRegen;
  assert(base > 0 && Math.abs(pc.stats.energyRegen - base * 1.4) < 1e-6, 'rain: +40% energy regen ' + pc.stats.energyRegen + ' vs ' + base);
  assert(g.buyFeed('cocoa').ok && g.feedFx('luck') === 0.5, 'cocoa: bot luck');
  assert(Math.abs(g.playerCombatant().stats.energyRegen - base) < 1e-6, 'rain removed on replace');
  // contract pay
  toMin(22 * 60); assert(g.buyFeed('stew').ok, 'stew again');
  g.state.contract = null; g.refreshBoard();
  const card = g.board().cards.find((c) => !c.story) || g.state.board.cards[0];
  assert(g.acceptContract(card.id).ok, 'accept');
  const done = playThrough(g);
  assert(done.feedBonus > 0 && done.feedBonus === Math.round((done.credits - done.feedBonus) * 0.1), 'stew +10% contract pay ' + done.feedBonus);
  // booth charging
  const f = g.activeFrame(); const c = g.playerCombatant(); c.hp = 1; c.shield = 0; f.hpFrac = 0.3;
  const m0 = g.sandboxClock().minute, cr0 = g.state.credits;
  const ch = g.socketCharge();
  assert(ch.ok, 'charged');
  eq([g.state.credits, c.hp, f.hpFrac], [cr0 - chargePrice(g.state.player.level), c.stats.hp, 1], 'paid and fully repaired');
  eq((g.sandboxClock().minute - m0 + 1440) % 1440, SOCKET_CHARGE.minutes, 'charging passes game time');
  eq(g.socketCharge().reason, 'full', 'no charge when full');
  g.socketEnter('aurum_plaza'); g.save();
  eq(loadGame({ store, slot: 'sandbox' }).state.sandbox.socket, { from: 'aurum_plaza' }, 'inside-the-Socket persists');
  const old = JSON.parse(JSON.stringify(g.state)); delete old.sandbox.feed; delete old.sandbox.socket;
  eq(createGame({ state: old, store: createSaveStore(memoryStorage()) }).feedInfo(), null, 'S4 saves load with no feed');
  eq(store.storage.getItem(SAVE_PREFIX + 'main'), storyText, 'story save untouched');
});

test('Sandbox S6 polish: neutral board text, no Succession, booth fee/cap vs repair kits, bot dock state, 20 h bot day', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store }); story.noAutosave = true;
  const g = createGame({ seed: 12, store, mode: 'sandbox' }); g.noAutosave = true;
  let mara = 0, storyMara = 0;
  for (let i = 0; i < 300; i++) { g.state.seed = story.state.seed = 1000 + i; g.refreshBoard(); story.refreshBoard(); mara += g.state.board.cards.filter((c) => /Mara|Quill/.test(c.blurb + c.client?.name)).length; storyMara += story.state.board.cards.filter((c) => /Mara/.test(c.blurb)).length; }
  eq(mara, 0, 'sandbox board never names Mara');
  assert(storyMara > 0, 'story board keeps its Mara tagline');
  eq(g.succession('Heir').reason, 'mode', 'no Succession in sandbox');
  g.state.player.level = 55;
  const lv = toUiWarehouse(g).legacy;
  assert(lv && lv.succession === null && lv.voices === null, 'legacy tab hides Succession and the Voices');
  story.state.player.level = 55;
  assert(toUiWarehouse(story).legacy.succession && toUiWarehouse(story).legacy.voices, 'story legacy tab unchanged');
  g.state.player.level = 1;
  for (const lvl of [1, 10, 30]) {
    const kit = consumableCost('repairKit', lvl), ch = chargePrice(lvl);
    assert(ch > kit && ch < kit / CONSUMABLES.repairKit.healPct, `L${lvl}: a full charge (${ch}) costs more than a 40% kit (${kit}), less than 2.5 kits`);
    eq(ch, Math.round(SOCKET_CHARGE.base * levelL(lvl)), 'charge follows the kit curve');
  }
  const toMin = (hhmm) => { const now = g.sandboxClock().minute; g.advanceMinutes((hhmm - now + 1440) % 1440); };
  toMin(17 * 60); g.state.credits = 5000;
  const hurt = () => { g.playerCombatant().hp = 1; };
  for (let i = 0; i < SOCKET_CHARGE.perDay; i++) { hurt(); const r = g.socketCharge(); assert(r.ok && r.left === SOCKET_CHARGE.perDay - 1 - i, 'charge ' + i); }
  hurt(); eq(g.socketCharge().reason, 'limit', 'cap reached');
  eq(g.socketState().charge.left, 0, 'none left today');
  toMin(7 * 60); hurt(); assert(g.socketCharge().ok, 'fresh charges after the day rolls');
  const b = { model: 'skitter', spd: 0, rel: 0, prog: 0, down: 0, unpaid: false };
  eq([botWhere(b), botWhere({ ...b, prog: botJobMin(b) * 0.5 }), botWhere({ ...b, down: 30 }), botWhere({ ...b, unpaid: true })], ['dock', 'out', 'broken', 'broken'], 'bot whereabouts');
  eq(BOT_DAY_HOURS, 20, 'realistic bot day');
  g.state.player.level = 5; g.state.credits = 5000; assert(g.buyBot('skitter').ok, 'bought');
  eq(g.botsState().bots[0].perDay, Math.round(botRate(g.botsState().bots[0]) * 20), 'per-day uses 20 h');
  eq(story.botsState(), null, 'story has no bots');
});

test('Sandbox kiosk S8: Trusted gate, lease/upgrade, post commission + sourced, riders on game time, fails, upkeep, away cap, persistence, harness rung', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store }); story.save();
  const storyText = store.storage.getItem(SAVE_PREFIX + 'main');
  eq(story.kioskState(), null, 'no kiosk in story');
  eq(story.leaseKiosk().ok, false, 'story cannot lease');
  eq(story.hud().kiosk, null, 'story hud has no kiosk line');
  const g = createGame({ seed: 21, store, mode: 'sandbox' }); g.noAutosave = true;
  eq(g.hud().kiosk, null, 'no kiosk line before leasing');
  g.state.credits = 50000; g.state.player.level = 10;
  eq(g.leaseKiosk().reason, 'rep', 'needs Trusted');
  g.state.factions.rep.freehaul = KIOSK_REP;
  assert(g.kioskState().gate.ok, 'gate open at Trusted');
  assert(g.leaseKiosk().ok, 'leased'); eq(g.state.credits, 50000 - KIOSK_LEVELS[0].cost, 'lease paid');
  eq(g.leaseKiosk().reason, 'level', 'Contract kiosk upgrade is level gated');
  let st = g.kioskState();
  eq(st.slots, 2, 'stall has 2 slots'); assert(st.offers.length === 5 && st.offers.every((o) => o.tier === 'street'), 'five street leads');
  const [a, b] = st.offers;
  const c0 = g.state.credits;
  assert(g.postKiosk(a.uid, 'commission').ok, 'post commission'); eq(g.state.credits, c0, 'commission is free');
  const fee = b.modes.find((m) => m.id === 'sourced').fee;
  assert(g.postKiosk(b.uid, 'sourced').ok, 'post sourced'); eq(g.state.credits, c0 - fee, 'sourcing fee paid');
  eq(g.postKiosk(g.kioskState().offers[0].uid, 'commission').reason, 'slots', 'slots full');
  eq(g.kioskState().offers.length, 3, 'posted leads leave the pool');
  assert(g.kioskSlot(1, 'cancel').ok && g.state.credits === c0, 'cancel while waiting refunds the fee');
  assert(g.postKiosk(g.kioskState().offers[0].uid, 'sourced').ok, 'post sourced again');
  g.tick(600 * GAME_MIN);
  st = g.kioskState();
  assert(st.total.jobs + st.total.fails >= 4, 'riders ran jobs over 10 h: ' + (st.total.jobs + st.total.fails));
  assert(st.posted.length === 2 && st.posted.every((j) => j.repeat), 'repeat keeps slots busy');
  eq(g.hud().kiosk, st.today.cr, 'hud kiosk line');
  eq(st.budget, KIOSK_AWAY_CAP, 'away queue filled');
  // sleep runs only the away queue; spam earns nothing; upkeep still bills each morning
  g.kioskWake(); const before = g.kioskState().total;
  g.sleep();
  const w = g.kioskWake();
  assert(w && w.worked === KIOSK_AWAY_CAP && w.upkeep === KIOSK_LEVELS[0].upkeep, 'sleep capped + upkeep billed ' + JSON.stringify(w));
  const jobs1 = g.kioskState().total.jobs + g.kioskState().total.fails, cr1 = g.state.credits;
  for (let i = 0; i < 5; i++) g.sleep();
  for (let i = 0; i < 20; i++) g.unlink('aurum_plaza', 30);
  eq(g.kioskState().total.jobs + g.kioskState().total.fails, jobs1, 'no rider work without Linked play');
  assert(g.state.credits < cr1, 'spam only costs upkeep');
  assert(before.jobs <= g.kioskState().total.jobs, 'totals grow');
  // fails cost standing and the sourced fee
  const K = g.state.sandbox.kiosk; K.standing = 0;
  g.tick(3000 * GAME_MIN);
  assert(g.kioskState().total.fails >= 1, 'something failed in 50 h');
  // upkeep debt stops pickups until paid
  g.state.credits = 0; K.budget = 0; g.sleep();
  assert(g.kioskState().owed > 0, 'owed upkeep');
  const j2 = g.kioskState().total.jobs + g.kioskState().total.fails; g.tick(900 * GAME_MIN);
  assert(g.kioskState().total.jobs + g.kioskState().total.fails <= j2 + 2, 'no new pickups while owed (only running jobs finish)');
  g.state.credits = 10000; assert(g.payKiosk().ok && !g.kioskState().owed, 'paid off');
  g.state.player.level = 12; assert(g.leaseKiosk().ok && g.kioskState().slots === 3 && g.kioskState().tiers.includes('pro'), 'upgraded to Contract kiosk');
  g.save();
  const back = loadGame({ store, slot: 'sandbox' });
  eq(back.kioskState().lv, 1, 'kiosk persists'); eq(back.kioskState().posted.length, g.kioskState().posted.length, 'posted jobs persist');
  const old = JSON.parse(JSON.stringify(back.state)); delete old.sandbox.kiosk;
  eq(createGame({ state: old, store: createSaveStore(memoryStorage()) }).kioskState().leased, false, 'S7 saves get no kiosk');
  eq(store.storage.getItem(SAVE_PREFIX + 'main'), storyText, 'story save untouched');
  assert(KIOSK_MODES.sourced.keep > KIOSK_MODES.sourced.fee && KIOSK_MODES.commission.fee === 0, 'modes make sense');
  // economy: the kiosk lands after 2-3 bots, adds less than hand play, and the maxed hub plateaus
  const H = runBotHarness({ days: 30, seed: 1 }), by = (n) => H.find((r) => r.name.startsWith(n));
  const typ = by('hand + bots + kiosk');
  assert(typ.kioskDay >= 8 && typ.kioskDay <= 18, 'kiosk leased mid-game: day ' + typ.kioskDay);
  const atLease = typ.rows[typ.kioskDay - 2];
  assert(atLease.bots.length / 2 >= 2, 'typical player has 2+ bots before the kiosk: ' + atLease.bots);
  for (const x of typ.rows) assert(x.kPerMin < x.handPerMin * 0.5, `kiosk day ${x.day}: ${x.kPerMin.toFixed(1)} vs hand ${x.handPerMin.toFixed(1)}`);
  assert(typ.final.kiosk.net > 0, 'kiosk pays for itself in the typical run');
  eq(by('EXPLOIT sleep-spam, Rider hub').final.kiosk.net <= 0, true, 'kiosk sleep-spam earns nothing');
  const cap = by('idle Rider hub');
  assert(Math.max(...cap.rows.map((x) => x.kPerMin)) < 220, 'hub plateau ' + Math.max(...cap.rows.map((x) => x.kPerMin)));
});

test('Sandbox S9 venues: salon looks per frame (price, rentals refused, hours, persistence, reset), venue resume, story untouched', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store }); story.save();
  const storyText = store.storage.getItem(SAVE_PREFIX + 'main');
  eq(story.salonState(), null, 'no salon in story');
  eq(story.frameLook(story.state.activeFrame), null, 'story frames have no look');
  eq(story.buyLook(story.state.activeFrame, { pri: 'teal' }).reason, 'mode', 'story cannot buy');
  const g = createGame({ seed: 9, store, mode: 'sandbox' }); g.noAutosave = true;
  const toMin = (hhmm) => { const now = g.sandboxClock().minute; g.advanceMinutes((hhmm - now + 1440) % 1440); };
  const base = g.state.activeFrame;
  eq(g.salonState().frames.map((f) => f.uid), [base], 'the owned base frame can be styled');
  toMin(8 * 60);
  eq(g.buyLook(base, { pri: 'teal' }).reason, 'closed', 'salon shut at 08:00');
  toMin(12 * 60);
  g.state.credits = 100;
  const want = { pri: 'teal', sec: 'white', acc: 'amber', finish: 'gloss', decal: 'num07', face: 'twin' };
  const price = COLOUR_PRICE.pri + COLOUR_PRICE.sec + COLOUR_PRICE.acc + FINISHES.find((f) => f.id === 'gloss').price + DECALS.find((d) => d.id === 'num07').price + FACES.find((f) => f.id === 'twin').price;
  eq(lookCost(null, want), price, 'cost is the sum of the new parts');
  eq(g.buyLook(base, want).reason, 'credits', 'too poor');
  g.state.credits = 2000;
  const r = g.buyLook(base, { ...want, bogus: 'x', face: 'nope' });
  assert(r.ok, 'bought'); eq(r.look, { pri: 'teal', sec: 'white', acc: 'amber', finish: 'gloss', decal: 'num07' }, 'unknown parts dropped');
  eq(g.state.credits, 2000 - r.cost, 'paid');
  eq(g.buyLook(base, r.look).reason, 'same', 'no charge for the same look');
  const before = g.state.credits;
  assert(g.buyLook(base, { ...r.look, pri: 'crimson' }).ok, 'repaint primary');
  eq(before - g.state.credits, COLOUR_PRICE.pri, 'only the changed part is charged');
  // a second, rented frame cannot be styled; a bought frame keeps its own look
  g.state.credits = 50000; g.state.player.level = 12;
  assert(g.buyFrame('gunner').ok, 'own a gunner');
  const gun = g.state.frames.find((f) => f.frameId === 'gunner').uid;
  assert(g.buyLook(gun, { pri: 'cobalt', face: 'visor' }).ok, 'gunner styled');
  eq(g.frameLook(base).pri, 'crimson', 'base frame keeps its own look');
  eq(g.frameLook(gun), { pri: 'cobalt', face: 'visor' }, 'per-frame looks');
  const rental = { ...g.state.frames.find((f) => f.uid === base), uid: 'rent1', base: false, rental: true };
  g.state.frames.push(rental);
  eq(g.buyLook('rent1', { pri: 'teal' }).reason, 'rental', 'rentals refused');
  assert(!g.salonState().frames.some((f) => f.uid === 'rent1') && g.salonState().rentals, 'rentals listed as not stylable');
  g.state.frames.pop();
  // venue resume + save/load
  g.venueEnter('salon', 'brightline'); g.save();
  const back = loadGame({ store, slot: 'sandbox' });
  eq(back.state.sandbox.venue, { id: 'salon', from: 'brightline' }, 'inside-a-venue persists');
  eq(back.frameLook(gun), { pri: 'cobalt', face: 'visor' }, 'looks persist');
  eq(back.hud().district, VENUES.salon.name, 'hud names the venue');
  back.venueLeave(); eq(back.state.sandbox.venue, null, 'leave clears it');
  assert(back.buyLook(gun, null).ok && back.frameLook(gun) === null, 'back to factory, free');
  // older sandbox saves get an empty looks book
  const old = JSON.parse(JSON.stringify(back.state)); delete old.sandbox.looks; delete old.sandbox.venue;
  const og = createGame({ state: old, store: createSaveStore(memoryStorage()) });
  eq(og.frameLook(base), null, 'S8 saves load with no looks');
  assert(VENUES.showroom.openAt(9 * 60) && !VENUES.showroom.openAt(21 * 60), 'showroom hours');
  eq(store.storage.getItem(SAVE_PREFIX + 'main'), storyText, 'story save untouched');
});

test('Sandbox S10 property: subletting, venue shares, the Exchange (determinism, persistence, reload reseed), lived-time rule, harness', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store }); story.save();
  const storyText = store.storage.getItem(SAVE_PREFIX + 'main');
  for (const f of ['propertyState', 'exchangeState']) eq(story[f](), null, `no ${f} in story`);
  for (const r of [story.letRoom('studio'), story.buyShare('socket'), story.exchangeTrade('HLT', 1)]) eq(r.reason, 'mode', 'story refuses');
  eq(story.hud().income, null, 'no income chip in story');
  const g = createGame({ seed: 11, store, mode: 'sandbox' }); g.noAutosave = true;
  const day = (n = 1) => { for (let d = 0; d < n; d++) { for (let h = 0; h < 16; h++) g.tick(60 * GAME_MIN); g.sleep(); } };
  // lettings
  g.state.player.level = 7; g.state.credits = 50000;
  eq(g.letRoom('studio').reason, 'level', 'letting gated by level');
  g.state.player.level = 18;
  eq(g.letRoom('capsule').reason, 'bad', 'the capsule cannot be let');
  eq(g.letRoom('studio').reason, 'bad', 'a room never lived in cannot be let');
  g.moveRoom('studio'); eq(g.letRoom('studio').reason, 'bad', 'the room you live in cannot be let');
  g.moveRoom('apartment');
  const c0 = g.state.credits; assert(g.letRoom('studio').ok && g.state.credits === c0 - LET.setup.studio, 'let the studio for the setup fee');
  eq(g.letRoom('studio').reason, 'bad', 'no double let');
  day(30);
  const P = g.state.sandbox.prop;
  assert(P.total.lease === ROOM_TIER.studio.rent * 30, `lease paid every night (${P.total.lease})`);
  assert(P.total.rent > P.total.lease, `tenants pay more than the lease over 30 days (${P.total.rent} vs ${P.total.lease})`);
  assert(g.propertyState().rooms.find((r) => r.id === 'studio').let, 'shown as let');
  const w = g.propertyWake(); assert(w && w.rent > 0 && w.moved.length, 'wake summary has rent and tenants');
  eq(g.propertyWake(), null, 'wake summary cleared once read');
  assert(g.moveRoom('studio').wasLet && !P.lets.studio, 'moving back in ends the letting');
  g.moveRoom('apartment'); g.letRoom('studio');
  assert(g.unletRoom('studio').ok && !P.lets.studio, 'stop letting');
  // venue shares + owner perks
  g.state.player.level = 9; eq(g.buyShare('socket').reason, 'level', 'shares gated by level');
  g.state.player.level = 18; g.state.credits = 200000;
  const feed0 = g.socketState().feeds[0].price;
  const b1 = g.buyShare('socket'), b2 = g.buyShare('socket'), b3 = g.buyShare('socket');
  assert(b1.ok && b2.price > b1.price && b3.ok, 'each 10% step costs a bit more');
  eq(g.buyShare('socket').reason, 'max', '30% cap');
  assert(g.socketState().feeds[0].price < feed0, 'owner discount on feeds');
  const nx0 = g.nexusPrice(1000); g.buyShare('showroom'); assert(g.nexusPrice(1000) < nx0, 'owner discount at the showroom');
  const d0 = P.total.div; day(5); assert(P.total.div - d0 > 5 * 0.5 * SHARE_VENUES.socket.profit * 0.3, `dividends paid (${P.total.div - d0})`);
  const s0 = g.state.credits, sr = g.sellShare('socket'); assert(sr.ok && sr.credits < b3.price && g.state.credits === s0 + sr.credits, 'sell back below the price');
  assert(g.hud().income && /Dividends/.test(g.hud().incomeTip), 'combined income chip');
  // Exchange: fee, trade, determinism
  g.state.player.level = 5; eq(g.exchangeTrade('HLT', 1).reason, 'level', 'exchange gated');
  g.state.player.level = 18;
  const e0 = g.exchangeState(), p = e0.tickers[0].price, cr0 = g.state.credits;
  const tb = g.exchangeTrade('HLT', 10); assert(tb.ok && tb.fee >= 2 && g.state.credits === cr0 - tb.value - tb.fee, 'buy with a fee');
  const ts = g.exchangeTrade('HLT', -10); assert(ts.ok && ts.pl < 0, 'an instant flip loses the fees');
  eq(g.exchangeTrade('HLT', -1).reason, 'none', 'nothing left to sell');
  const run = (epoch) => { const X = newEx(); X.epoch = epoch; exAdvance(X, 60 * 50, 60 * 50, 'det'); return JSON.stringify(X.px); };
  eq(run(1), run(1), 'same seed + epoch = same prices');
  assert(run(1) !== run(2), 'a new epoch moves differently');
  assert(g.exchangeState().tickers.every((t) => t.hist.length > 1 && t.hist.length <= 72), 'price history kept, capped at 72 h');
  // persistence + reload reseeds the future
  g.exchangeTrade('KSF', 5); g.save();
  const before = JSON.stringify(g.state.sandbox.ex.px), ep = g.state.sandbox.ex.epoch;
  const back = loadGame({ store, slot: 'sandbox' }); back.noAutosave = true;
  eq(JSON.stringify(back.state.sandbox.ex.px), before, 'prices persist');
  eq(back.exchangeState().tickers.find((t) => t.id === 'KSF').qty, 5, 'holdings persist');
  eq(back.state.sandbox.ex.epoch, ep + 1, 'reload bumps the epoch');
  assert(back.propertyState().venues.find((v) => v.id === 'socket').own > 0, 'shares persist');
  // lived-time rule: sleep-spam earns no rent/dividends and no drift
  const spam = createGame({ seed: 5, store: createSaveStore(memoryStorage()), mode: 'sandbox' }); spam.noAutosave = true;
  spam.state.player.level = 20; spam.state.credits = 400000;
  for (const id of ['studio', 'apartment', 'loft']) spam.moveRoom(id);
  spam.letRoom('studio'); spam.letRoom('apartment'); for (let i = 0; i < 3; i++) { spam.buyShare('salon'); spam.buyShare('socket'); }
  for (let i = 0; i < 30; i++) spam.sleep();
  const SP = spam.state.sandbox.prop;
  assert(SP.total.rent + SP.total.div < SP.total.lease, `sleep-spam loses money (${SP.total.rent + SP.total.div} in, ${SP.total.lease} lease)`);
  // older saves get empty property + a fresh market
  const old = JSON.parse(JSON.stringify(back.state)); delete old.sandbox.prop; delete old.sandbox.ex;
  const og = createGame({ state: old, store: createSaveStore(memoryStorage()) });
  assert(og.propertyState().rooms.every((r) => !r.let) && og.exchangeState().tickers.length === TICKERS.length, 'S9 saves load');
  // harness: modest, no exploit
  const H = runProperty({ days: 40, seed: 1, seeds: 120 });
  const avg = H.ceiling.reduce((a, x) => a + x.net, 0) / H.ceiling.length / 16;
  assert(avg > 40 && avg < 140, `property ceiling ${avg.toFixed(0)} cr per real minute (bots ~170, kiosk ~140)`);
  for (const [id, v] of Object.entries(H.paper.lets)) assert(v.payback >= 8 && v.payback <= 30, `let ${id} payback ${v.payback} days`);
  for (const [id, v] of Object.entries(H.paper.shares)) assert(v.payback >= 15 && v.payback <= 45, `share ${id} payback ${v.payback} days`);
  const X = H.exchange, bh = X['buy & hold (equal weight)'];
  assert(bh.mean > -3 && bh.mean < 12 && bh.sd > 8, `buy & hold small positive with real variance (${bh.mean} ± ${bh.sd})`);
  for (const [k, v] of Object.entries(X)) if (!k.startsWith('buy')) assert(v.mean < bh.mean, `${k} doesn't beat buy & hold (${v.mean})`);
  eq(store.storage.getItem(SAVE_PREFIX + 'main'), storyText, 'story save untouched');
});

test('Sandbox S11 telemetry chip: offer gate, decline, stipend timing + lived-time rule, thread beats, data drop, each ending, save/load', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store }); story.save();
  const storyText = store.storage.getItem(SAVE_PREFIX + 'main');
  eq(story.chipState(), null, 'no chip in story');
  for (const r of [story.chipOffer(), story.chipFit()]) eq(r.reason, 'mode', 'story refuses');
  eq(story.hud().chip, null, 'no chip status in story');
  story.refreshBoard(); assert(!story.board().cards.some((c) => c.chipDrop), 'no data drop in story');
  const mk = (seed) => { const st = createSaveStore(memoryStorage()), g = createGame({ seed, store: st, mode: 'sandbox' }); g._store = st; g.noAutosave = true; g.state.player.level = 4; g.syncSandboxDistricts?.(); return g; };
  const day = (g, n = 1, hrs = 16) => { for (let d = 0; d < n; d++) { for (let h = 0; h < hrs; h++) g.tick(60 * GAME_MIN); g.sleep(); } };
  const g = mk(21), pays = []; g.on('chip', (p) => { if (p.week) pays.push(p); });
  // offer: not before day 3 / level 3, once, and declining costs nothing
  eq(g.chipOffer().reason, 'early', 'no offer on day 1');
  day(g, 2);
  g.state.player.level = 2; eq(g.chipOffer().reason, 'early', 'no offer below level 3'); g.state.player.level = 4;
  const c0 = g.state.credits, o = g.chipOffer(); assert(o.ok && o.perWeek > 0, 'offer made on day 3');
  eq(g.chipOffer().reason, 'done', 'offer made only once');
  g.chipDecline(); eq(g.state.credits, c0, 'declining costs nothing');
  day(g, 3); eq(g.state.sandbox.chip.paid, 0, 'nothing paid without the chip');
  eq(g.chipLead(), null, 'no thread without the chip');
  // revisit: fit at the booth; stipend every 7th morning, scaled by linked minutes only
  const fit = g.chipFit(); assert(fit.ok, 'fit after declining'); eq(g.chipFit().reason, 'on', 'no double fit');
  day(g, 6); eq(pays.length, 0, 'no stipend before day 7');
  assert(g.chipLead()?.npc === 'reg_tess', 'odd morning report after 2 nights opens the first lead');
  const before = g.state.credits; day(g, 1);
  eq(pays.length, 1, 'stipend on the 7th morning');
  const full = Math.round(CHIP_WEEK_CAP * chipRate(4));
  assert(pays[0].pay === full && g.state.credits - before >= full - 1000, `a full linked week pays the cap (${pays[0].pay} = ${full})`);
  assert(full > 300 && full < 1200, `weekly stipend ≈ a day of hand income at L4 (${full})`);
  day(g, 7, 2); eq(pays[1].pay, Math.round(7 * 120 * chipRate(4)), 'a light week pays only its linked minutes');
  // sleep-spam: no linked minutes, no stipend
  const sp = mk(22); for (let i = 0; i < 3; i++) sp.sleep(); sp.chipOffer(); sp.chipFit(); const s0 = sp.state.credits;
  for (let i = 0; i < 21; i++) sp.sleep();
  eq(sp.state.sandbox.chip.paid, 0, 'sleep-spam earns no stipend'); assert(sp.state.credits <= s0, 'sleep-spam loses money (rent)');
  // thread: wrong NPCs do nothing, right ones advance in order
  eq(g.chipTalk('stylist_vee').ok, false, 'Vee before Tess does nothing');
  eq(g.chipTalk('reg_tess').beat, 2, 'Tess'); eq(g.chipTalk('stylist_vee').beat, 3, 'Vee'); eq(g.chipTalk('bazaar').beat, 4, 'Dov');
  eq(g.chipChoose('keep').ok, false, 'no choice before Rue');
  g.refreshBoard(); const drop = g.board().cards.find((c) => c.chipDrop === 'drop');
  assert(drop && drop.archetype === 'courier' && /Quietlight/.test(drop.title), 'data drop courier on the board');
  assert(g.acceptContract(drop.id).ok, 'take the drop');
  const out = g.finishContract({}); assert(out.ok && out.chip === 'label', 'delivering reads the label');
  eq(g.chipLead().npc, 'rue', 'Rue is the next lead'); eq(g.chipState().notes.length, 6, 'journal has six notes');
  g.refreshBoard(); assert(!g.board().cards.some((c) => c.chipDrop), 'drop gone once delivered');
  // save/load mid-thread
  g.chipTrack(true); g.save();
  const raw = JSON.parse(JSON.stringify(g.state)), re = loadGame({ store: g._store, slot: 'sandbox' });
  eq(re.chipLead().npc, 'rue', 'thread persists'); assert(re.state.sandbox.chip.track && re.chipState().on, 'tracking + chip persist');
  // the three endings from the same point
  const ends = {};
  for (const id of Object.keys(CHIP_ENDINGS)) {
    const e = createGame({ state: JSON.parse(JSON.stringify(raw)), store: createSaveStore(memoryStorage()) }); e.noAutosave = true;
    const r = e.chipChoose(id); assert(r.ok && e.chipState().ending.id === id && e.chipLead() === null, `${id} closes the thread`);
    eq(e.chipChoose('keep').ok, false, 'one choice only');
    const ps = []; e.on('chip', (p) => { if (p.week) ps.push(p.pay); }); day(e, 14); ends[id] = { e, ps };
  }
  assert(ends.keep.ps[0] > full * 1.4 && ends.keep.e.chipState().on, `keep: Panel Gold ×1.5 (${ends.keep.ps[0]})`);
  assert(ends.remove.ps.length === 0 && !ends.remove.e.chipState().on && ends.remove.e.chipFit().reason === 'ended', 'remove: no stipend, no refit');
  const rf = ends.remove.e; rf.state.credits = 9999; const sk = rf.socketState().feeds[0];
  assert(sk.hours > FEED[sk.id].hours, 'remove: feeds last longer');
  assert(ends.turn.ps.length && ends.turn.ps[0] < full * 0.6, `turn: half stipend (${ends.turn.ps[0]})`);
  const T = ends.turn.e; T.refreshBoard(); const rd = T.board().cards.find((c) => c.chipDrop === 'rue');
  assert(rd && /Rue/.test(rd.title), 'turn: Rue posts a weekly drop'); T.acceptContract(rd.id); T.finishContract({});
  T.refreshBoard(); assert(!T.board().cards.some((c) => c.chipDrop), 'one Rue drop per week');
  day(T, 7); T.refreshBoard(); assert(T.board().cards.some((c) => c.chipDrop === 'rue'), 'next week, another');
  // removing mid-thread pauses it; refitting resumes
  const m = createGame({ state: JSON.parse(JSON.stringify(raw)), store: createSaveStore(memoryStorage()) });
  assert(m.chipRemove().ok && m.chipLead() === null, 'chip out pauses the thread'); m.chipFit(); eq(m.chipLead().npc, 'rue', 'refit resumes it');
  // older sandbox saves start with no offer
  const old = JSON.parse(JSON.stringify(raw)); delete old.sandbox.chip;
  const og = createGame({ state: old, store: createSaveStore(memoryStorage()) });
  assert(!og.chipState().offered && !og.chipState().on && og.chipState().beat === 0, 'S10 saves: offer not yet made');
  eq(LEADS.length + 1, NOTES.length, 'a note per beat');
  eq(store.storage.getItem(SAVE_PREFIX + 'main'), storyText, 'story save untouched');
});

test('Sandbox S12: sky suite + observatory gates (finale flag), letable; lane runs (gates, fee, purse, ghost, scratch), below hand pay', () => {
  const store = createSaveStore(memoryStorage());
  const story = createGame({ seed: 3, store }); story.noAutosave = true;
  const storyText = store.storage.getItem(SAVE_PREFIX + 'main');
  eq([story.moveRoom('skysuite').ok, story.raceEnter().ok], [false, false], 'story: no sky suite, no lane runs');
  const g = createGame({ seed: 12, store, mode: 'sandbox' }); g.noAutosave = true;
  const K = ROOM_TIER.skysuite, O = ROOM_TIER.observatory, P = ROOM_TIER.penthouse;
  assert(K.level > P.level && O.level > K.level && K.deposit > P.deposit * 1.5 && O.deposit > K.deposit * 1.5 && O.rent > K.rent && K.rent > P.rent, 'tiers 6–7 climb past the penthouse');
  g.state.credits = 500000; g.state.player.level = 40;
  const tier = (id) => g.roomState().tiers.find((t) => t.id === id);
  eq([tier('observatory').locked, tier('observatory').storyLock, tier('skysuite').storyLock], [true, true, false], 'observatory story-locked');
  eq(g.moveRoom('observatory').reason, 'story', 'refused without the finale flag');
  g.state.player.level = K.level - 1; eq(g.moveRoom('skysuite').reason, 'level', 'sky suite level gate');
  g.state.player.level = K.level; g.state.sandbox.nightsPrepaid = 0; const c0 = g.state.credits;
  assert(g.moveRoom('skysuite').ok && c0 - g.state.credits === K.deposit && g.homeDistrict() === 'portside', 'sky suite: deposit + Portside home');
  g.setStoryClear(true);
  eq([tier('observatory').storyLock, g.moveRoom('observatory').reason], [false, 'level'], 'finale flag lifts the lock, level still gates');
  g.state.player.level = O.level; assert(g.moveRoom('observatory').ok, 'observatory once Story is finished');
  const sk = g.propertyState().rooms.find((r) => r.id === 'skysuite');
  assert(sk && sk.can && sk.setup === LET.setup.skysuite, 'the sky suite can be let out');
  assert(g.letRoom('skysuite').ok, 'let the sky suite');
  // lane runs
  const r = createGame({ seed: 13, store: createSaveStore(memoryStorage()), mode: 'sandbox' }); r.noAutosave = true;
  r.state.player.level = RACE.level - 1; r.state.credits = 5000;
  eq(r.raceEnter().reason, 'level', 'race level gate');
  r.state.player.level = 20; eq(r.raceEnter().reason, 'where', 'only at Portside');
  r.state.districts.current = RACE.district;
  eq(r.raceFinish(50).ok, false, 'no finish without entering');
  const fee = raceFee(20); assert(raceFee(30) > fee * 2 && fee > 30, 'fee scales with level');
  r.state.credits = fee - 1; eq(r.raceEnter().reason, 'credits', 'fee needed');
  r.state.credits = 5000; const e = r.raceEnter(); eq([e.ok, e.fee, r.state.credits], [true, fee, 5000 - fee], 'fee paid');
  eq([r.raceFinish(RACE.ref * RACE.minLap - 1).ok, r.raceState().entered], [false, false], 'impossible laps refused (entry spent)');
  r.raceEnter();
  const pts = [8, -41, 0, -41, -10, -41];
  const w = r.raceFinish(RACE.ref * RIVALS[0].k - 0.5, pts);
  eq([w.ok, w.place, w.pay, w.pb], [true, 1, Math.round(fee * RACE.purse[0]), true], 'record lap wins the top purse');
  eq(r.raceState().board[0].you, true, 'you top the board');
  eq(r.raceGhost().pts, pts, 'best lap kept as ghost');
  r.raceEnter(); const s = r.raceFinish(RACE.ref * 1.5, [1, 1]);
  eq([s.place, s.pay, s.pb, r.raceGhost().pts], [RIVALS.length + 1, 0, false, pts], 'slow lap: no purse, ghost kept');
  r.raceEnter(); r.raceAbort(); eq([r.raceState().entered, r.raceFinish(40).ok], [false, false], 'scratch forfeits the fee');
  const back = createGame({ state: JSON.parse(JSON.stringify(r.state)), store: createSaveStore(memoryStorage()) });
  eq([back.raceState().best, back.raceState().runs], [r.raceState().best, 4], 'race record persists');
  const old = JSON.parse(JSON.stringify(r.state)); delete old.sandbox.race;
  eq(createGame({ state: old, store: createSaveStore(memoryStorage()) }).raceState().runs, 0, 'older saves get a fresh record');
  const rows = runRace({ days: 40, seed: 1 }), worst = Math.max(...rows.map((x) => x.ratio));
  assert(rows.length > 10 && worst < 0.6, `winning every lane run pays under 0.6× hand contracts per minute (${worst.toFixed(2)})`);
  if (!QUICK) {
    const H = runBotHarness({ days: 60 }), by = (n) => H.find((x) => x.name.includes(n)).moves;
    const ks = by('climbs homes (typical)').find((x) => x.id === 'skysuite')?.day;
    assert(ks >= 28 && ks <= 45, `sky suite is late-game (day ${ks})`);
    assert(!by('climbs homes (typical)').some((x) => x.id === 'observatory'), 'no observatory without Story');
    const ob = by('Story finished').find((x) => x.id === 'observatory')?.day;
    assert(ob >= 42, `observatory is the last goal (day ${ob})`);
  }
  eq(store.storage.getItem(SAVE_PREFIX + 'main'), storyText, 'story save untouched');
});

test('H2 body drift: pure, bounded, reversible, slow; sim ticks it in Sandbox only; old saves get a body slot', () => {
  eq(driftStep(0, 0, 0), 0, 'no time, no drift');
  eq(driftStep(0.5, 0, 1e9), 0, 'floors at 0');
  eq(driftStep(0.5, 1e9, 0), 1, 'caps at 1');
  let d = 0; for (let day = 0; day < 10; day++) d = driftStep(d, 18 * 60, 6 * 60);
  assert(Math.abs(d) < 1e-9, `18 h linked / 6 h rest holds steady (${d})`);
  d = 0; for (let day = 0; day < 5; day++) d = driftStep(d, 24 * 60, 0);
  assert(d > 0.15 && d < 0.25, `five game days fully linked is only a little pale (${d.toFixed(3)})`);
  eq(driftLabel(d), 'pale', 'label');
  for (let n = 0; n < 7; n++) d = driftStep(d, 14 * 60, 10 * 60);
  assert(d < 0.05, `a week of normal days with sleep brings it back (${d.toFixed(3)})`);
  eq(driftStep(driftStep(0, 24 * 60 * DRIFT_DAYS, 0), 0, 0), 1, 'DRIFT_DAYS fully linked = wasting');
  const look = { body: { weight: 0.2, muscle: 0.3 }, face: { eye_bags: 0 }, skin: { pallor: 0, shadows: 0 }, posture: 0.2 };
  eq(driftLook(look, 0), look, 'zero drift returns the look itself');
  const w = driftLook(look, 1);
  assert(w.body.weight < 0 && w.body.muscle < 0 && w.face.eye_bags > 0.5 && w.skin.pallor > 0.5 && w.posture < 0, 'full drift reads Lock-in');
  eq(look.body.weight, 0.2, 'driftLook does not mutate the save');
  const g = createGame({ seed: 4, mode: 'sandbox', store: createSaveStore(memoryStorage()) }); g.noAutosave = true;
  eq(g.bodyState().drift, 0, 'fresh sandbox starts rested');
  g.tick(GAME_MIN * 600);
  assert(g.bodyState().drift > 0, 'linked play drifts');
  const before = g.bodyState().drift; g.sleep();
  assert(g.bodyState().drift < before, 'sleeping recovers');
  const old = JSON.parse(JSON.stringify(g.state)); delete old.sandbox.body;
  const back = createGame({ state: old, store: createSaveStore(memoryStorage()) });
  eq([back.bodyState().look, back.bodyState().drift], [null, 0], 'older saves get an empty body slot (game seeds a default look)');
  const st = createGame({ seed: 4, store: createSaveStore(memoryStorage()) }); st.noAutosave = true;
  eq(st.bodyState(), null, 'story has no body');
});

test('H3 human side: activities undo drift gently, cost time, diminish; note after day 4 or the chip thread; ties once a day', () => {
  eq(activityStep(0.5, 'meal', 0), 0.45, 'a meal takes 0.05 off');
  eq(activityStep(0.01, 'meal', 0), 0, 'floors at 0');
  assert(activityCut('meal', 1) === 0.025 && activityCut('meal', 5) === 0.0125, 'same activity again: half, then a quarter');
  eq(activityCut('nope', 0), 0, 'unknown activity does nothing');
  assert(ACTIVITIES.meal.cut <= 0.05 && ACTIVITIES.stretch.cut < ACTIVITIES.dance.cut, 'gentle: one meal undoes about one fully linked day');
  const h = newHumanSide();
  assert(!noteDue(h, 3, false) && noteDue(h, 4, false) && noteDue(h, 1, true), 'note from day 4, or once the chip thread has ended');
  h.note = 4; assert(!noteDue(h, 9, true), 'only once');
  eq(tieTalk(h, 'mari', 2).tier, 0, 'first talk speaks tier 0');
  eq([tieTalk(h, 'mari', 2).raised, h.ties.mari], [false, 1], 'a second talk the same day does not raise the tie');
  eq(tieTalk(h, 'mari', 3).tier, 1, 'next day speaks tier 1');
  for (let d = 4; d < 20; d++) tieTalk(h, 'mari', d);
  eq(h.ties.mari, TIE_MAX, 'capped');
  const g = createGame({ seed: 7, mode: 'sandbox', store: createSaveStore(memoryStorage()) }); g.noAutosave = true;
  g.state.sandbox.body.drift = 0.4;
  const m0 = g.sandboxClock().minute, r = g.humanAct('meal');
  assert(r.ok && Math.abs(r.drift - (0.35 - 45 * 3 / 36000)) < 1e-6, `meal + 45 min out of the Link (${r.drift})`);
  eq((g.sandboxClock().minute - m0 + 1440) % 1440, 45, 'costs 45 game minutes');
  const r2 = g.humanAct('meal');
  assert(r.drift - r2.drift < 0.03 && r.drift - r2.drift > 0.02, 'second meal the same day helps half as much');
  assert(!g.humanNote(), 'no note on day 1');
  g.state.sandbox.chip.ending = { id: 'keep' };
  assert(g.humanNote() && !g.humanNote(), 'chip ending brings the note, once');
  const old = JSON.parse(JSON.stringify(g.state)); delete old.sandbox.human;
  const back = createGame({ state: old, store: createSaveStore(memoryStorage()) });
  eq(back.humanState().found, false, 'older saves get a human-side slot');
  const st = createGame({ seed: 4, store: createSaveStore(memoryStorage()) }); st.noAutosave = true;
  eq([st.humanState(), st.humanAct('meal').ok], [null, false], 'story has no human side');
});

test('H4 places: opening hours wrap midnight, Boiler Room unlocks on a tie, honest scan, Pell arc in order', () => {
  assert(openAt('clinic', 8 * 60) && openAt('clinic', 17 * 60 + 59) && !openAt('clinic', 18 * 60) && !openAt('clinic', 3 * 60), 'clinic 08-18');
  assert(openAt('gym', 23 * 60) && openAt('gym', 60) && !openAt('gym', 2 * 60) && openAt('gym', 7 * 60) && !openAt('gym', 12 * 60), 'gym evenings past midnight + early mornings');
  assert(openAt('gym', 1440 + 7 * 60) && openAt('nowhere', 5), 'minutes wrap; unknown places are always open');
  const h = newHumanSide();
  assert(!gymUnlocked(h), 'locked at first');
  h.ties.bram = 2; assert(gymUnlocked(h), 'Bram tie 2 opens it');
  const s0 = scanReport(0), s1 = scanReport(0.5);
  eq([s0.muscle, s0.toWasting], [100, 14], 'rested body: full marks, 14 fully linked days to wasting');
  assert(s1.muscle < s0.muscle && s1.colour < s0.colour && s1.toWasting === 2, 'drift shows honestly');
  eq(scanReport(0.9).toWasting, 0, 'already wasting');
  const a = newHumanSide();
  eq([arcNext(a, 'pell'), arcNext(a, 'mari')], [null, null], 'nothing before the roof is found and Pell has been looked in on');
  a.found = true; a.neighbour = 3;
  eq(arcNext(a, 'sena'), null, 'beats cannot be skipped');
  const order = ['pell', 'mari', 'sena', 'pell'];
  for (const w of order) { const n = arcNext(a, w); assert(n === a.arc + 1, 'step ' + w); a.arc = n; }
  eq([a.arc, arcNext(a, 'pell')], [ARC_END, null], 'ends quietly, once');
  const g = createGame({ seed: 9, mode: 'sandbox', store: createSaveStore(memoryStorage()) }); g.noAutosave = true;
  g.state.sandbox.body.drift = 0.3;
  const r = g.humanScan();
  assert(r && r.report.drift <= 0.3 && r.min === 10 && g.humanState().scans.length === 1, 'scan costs 10 min and is recorded');
  const p = g.humanAct('physio');
  assert(p.ok && p.drift < r.drift - 0.015, 'walking bars cut drift');
  eq(g.humanGym(), false, 'gym door shut'); g.state.sandbox.human.ties.kesh = 2; eq([g.humanGym(), g.humanGym()], ['new', true], 'opens once, stays open');
  const old = JSON.parse(JSON.stringify(g.state)); delete old.sandbox.human.arc; delete old.sandbox.human.scans;
  const back = createGame({ state: old, store: createSaveStore(memoryStorage()) });
  eq([back.humanState().arc, back.humanArc('pell')], [0, null], 'H3 saves get the H4 slots');
  const st = createGame({ seed: 4, store: createSaveStore(memoryStorage()) }); st.noAutosave = true;
  eq([st.humanScan(), st.humanArc('pell'), st.humanGym()], [null, null, false], 'story has none of it');
});

console.log(`\n${pass} passed, ${fail} failed${fail ? ': ' + failures.join(', ') : ''}`);
process.exit(fail ? 1 : 0);
