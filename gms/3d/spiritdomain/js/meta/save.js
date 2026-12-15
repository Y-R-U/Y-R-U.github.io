import { createMeta, SCHEMA, checkTitles } from './meta.js';
import { BASES } from '../data/items.js';
import { starterSword } from './items.js';
import { LEGACY } from '../data/survivors.js';

// localStorage, versioned. The key names carry the storage version (v1); `schema` inside is the shape of meta.
//   spiritdomain.save.v1       { schema, savedAt, meta }      synced to the account
//   spiritdomain.save.v1.bak   the last copy that loaded cleanly  (never synced; the corruption fallback)
//   spiritdomain.settings.v1   settings                        synced
// There is no mid-dimension resume slot: a run in progress is never saved, so nothing half-played can travel.
export const SAVE_KEY = 'spiritdomain.save.v1', BAK_KEY = 'spiritdomain.save.v1.bak', SET_KEY = 'spiritdomain.settings.v1';
export const SYNC_KEYS = [SAVE_KEY, SET_KEY];

const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
// Schema 1 is lane 2's in-memory meta: { level, xp, coins, anchors, relics, gear:[], attributes, weapon, zone, cleared... }.
const MIGRATE = {
  1(o) { const m = createMeta(); for (const k of ['level', 'xp', 'coins', 'anchors', 'zone', 'runs', 'deaths']) if (Number.isFinite(o[k])) m[k] = o[k]; for (const k of ['relics', 'titles', 'skills', 'entryBoons']) if (Array.isArray(o[k])) m[k] = o[k]; if (o.cleared && typeof o.cleared === 'object') m.cleared = o.cleared; m.best = Math.max(0, ...Object.keys(m.cleared).map(Number).filter(Number.isFinite)); m.asc.cycleBest = m.best; m.anchors = Math.min(3, m.anchors); m.schema = 2; return m; },
};
export function migrate(o) {
  if (!o || typeof o !== 'object') throw new Error('not a save');
  let s = o.schema ?? 1; if (s > SCHEMA) throw new Error('save from a newer build: schema ' + s);
  while (s < SCHEMA) { o = MIGRATE[s](o); s = o.schema; }
  return fill(o);
}
// Defaults for anything a valid save is missing, so a field added later never crashes an older save.
function fill(o) {
  // Saves from before survivors could be rescued keep the people (and so the services) they already had.
  if (!Array.isArray(o.survivors)) o.survivors = o.runs > 0 || o.best > 0 || o.seenIntro || o.level > 1 ? [...LEGACY] : [];
  const d = createMeta();
  for (const k in d) if (o[k] === undefined || (typeof d[k] !== typeof o[k] && !(d[k] === null || o[k] === null))) o[k] = d[k];
  for (const k of ['mats', 'asc', 'stats', 'attrs', 'shop', 'final', 'quests']) o[k] = { ...d[k], ...o[k] };
  if (o.endlessRun && !(o.endlessRun.depth >= 1)) o.endlessRun = null;
  o.inv = o.inv.filter((it) => it && BASES[it.base] && Array.isArray(it.aff)); o.level = Math.max(1, Math.min(100, num(o.level, 1))); o.anchors = Math.max(0, Math.min(3, num(o.anchors, 0)));
  o.nextUid = Math.max(num(o.nextUid, 1), ...o.inv.map((it) => it.uid + 1));
  for (const s in o.eq) if (!o.inv.some((it) => it.uid === o.eq[s])) delete o.eq[s];
  if (!o.titles.includes(o.title)) o.title = o.titles[0] || ''; checkTitles(o);
  if (!o.eq.weapon) { const s = starterSword(); s.uid = o.nextUid++; o.inv.push(s); o.eq.weapon = s.uid; }
  return o;
}
export function valid(m) { return !!m && typeof m === 'object' && Number.isFinite(m.level) && m.level >= 1 && Number.isFinite(m.coins) && Array.isArray(m.inv) && m.eq && typeof m.eq === 'object'; }
function parse(raw) {
  const o = JSON.parse(raw), inner = o && o.meta ? { ...o.meta, schema: o.schema ?? o.meta.schema } : o;
  if (!inner || !Number.isFinite(inner.level) || !Number.isFinite(inner.coins)) throw new Error('save failed its checks');
  const m = migrate(inner); if (!valid(m)) throw new Error('save failed its checks'); return m;
}

// -> { meta, from: 'save' | 'backup' | 'new', error? }   Never throws.
export function loadSave(store = globalThis.localStorage) {
  let raw = null, error = null;
  try { raw = store.getItem(SAVE_KEY); } catch (e) { error = e; }
  if (raw) { try { return { meta: parse(raw), from: 'save' }; } catch (e) { error = e; } }
  try { const b = store.getItem(BAK_KEY); if (b) return { meta: parse(b), from: 'backup', error }; } catch (e) { error ||= e; }
  return { meta: createMeta(), from: 'new', error };
}
// Writes the save; the copy that was there becomes the backup only if it still loads, so one bad write never eats both.
export function writeSave(meta, store = globalThis.localStorage) {
  try {
    const old = store.getItem(SAVE_KEY); if (old) { try { parse(old); store.setItem(BAK_KEY, old); } catch { /* keep the older backup */ } }
    store.setItem(SAVE_KEY, JSON.stringify({ schema: SCHEMA, savedAt: Date.now(), meta })); return true;
  } catch { return false; }
}
export function wipeSave(store = globalThis.localStorage) { try { store.removeItem(SAVE_KEY); store.removeItem(BAK_KEY); } catch { /* private mode */ } }
export function hasSave(store = globalThis.localStorage) { try { return !!store.getItem(SAVE_KEY); } catch { return false; } }
// For the account layer's two-saves chooser.
export function describeSave(raw) { try { const m = parse(typeof raw === 'string' ? raw : JSON.stringify(raw)); return [`Level ${m.level}`, `Dimension ${m.zone}${m.best ? `, best ${m.best}` : ''}${m.asc.rank ? `, ascended ${m.asc.rank}` : ''}`]; } catch { return ['Spirit Domain save']; } }
