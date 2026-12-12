// Optional br8t account layer. Imported dynamically by main.js and never awaited: offline, blocked or broken, the game
// plays on from localStorage. main.js skips it under ?auto / ?shot / ?test so headless runs stay hermetic.
// Only the career save and settings travel; there is no mid-run slot to sync (a run in progress is never saved).
import { syncLocalKeys } from '/lib/auth/localsync.js';
import { SYNC_KEYS, SAVE_KEY, describeSave } from './meta/save.js';

let menu = false;
export const cloud = syncLocalKeys({
  gameId: 'spiritdomain',
  keys: SYNC_KEYS,
  describe: (keys) => (keys[SAVE_KEY] ? describeSave(keys[SAVE_KEY]) : ['No save yet']),
  nudge: 'callout',
  canPester: () => menu,            // the title and the Sanctum only, never mid-run
});
export function setMenu(v) { menu = !!v; if (v) { try { cloud.checkpoint(); } catch { /* offline */ } } }
export function finished() { try { cloud.matchCompleted(); } catch { /* offline */ } }
