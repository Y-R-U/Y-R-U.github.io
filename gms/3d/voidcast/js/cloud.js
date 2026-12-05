// VOIDCAST ↔ br8t account glue. save.js keeps writing localStorage as before;
// syncLocalKeys mirrors the one save blob to the player's account. main.js
// imports this dynamically and swallows any failure, so an unreachable
// account layer just means a local-only save. There is no mid-run state in the
// save, so nothing half-played can travel between devices.
import { syncLocalKeys } from "/lib/auth/localsync.js";

const KEY = "voidcast.save.v1";

function describe(k) {
  const s = k[KEY] || {};
  const story = s.story || {};
  const stars = Object.values(story.stars || {}).reduce((t, v) => t + (+v || 0), 0);
  const done = Math.max(0, (story.unlocked || 1) - 1);
  const out = [];
  out.push(story.done ? "Story complete" : `${done} of 50 contracts cleared · ${stars} stars`);
  out.push(`${Math.round(+s.subs || 0).toLocaleString("en-GB")} subs banked`);
  const best = +(s.best && s.best.score) || 0;
  out.push(best ? `Open Contract best ${Math.round(best).toLocaleString("en-GB")}` : "No Open Contract run yet");
  return out;
}

export function start(canPester) {
  const sync = syncLocalKeys({ gameId: "voidcast", keys: [KEY], describe, nudge: "callout", canPester, pesterHoldMs: 6000 });
  return () => { try { sync.matchCompleted(); } catch (e) { /* never block results */ } };
}
