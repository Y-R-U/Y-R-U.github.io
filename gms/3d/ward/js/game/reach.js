// The town's doors: which places may be gone into yet. The same rules as `gate` in js/story/index.js, `open` in home and walks, `bars` in after.js and ways.js, read from the save. No page, no three.js: Node can test it.
import { heroLevel } from './level.js';
import { levelFor } from './skills.js';
import { TUNE } from './tuning.js';
const free = new URLSearchParams(globalThis.location?.search || '').get('story') === 'off';
export const SITE_LEVEL = 18, DOCKS_LEVEL = 20;
// the gate behind the street works: once the Foreman has been beaten, or from hero level 18 on. The same without a story
// The Harbour Road connection starts at the ground-floor gate of the flats.
export const docksOpen = D => !!D.places?.docks || (!!D.places?.site && (D.lairs?.lord?.won > 0 || heroLevel(id => levelFor(D.skills?.[id] || 0)) >= DOCKS_LEVEL - 1e-6));
export const siteOpen = D => !!D.places?.site || D.lairs?.foreman?.won > 0 || heroLevel(id => levelFor(D.skills?.[id] || 0)) >= SITE_LEVEL - 1e-6;
// the station and the unit, once the story is told: somebody there has a reason to ask for him (js/game/happenings/slipper.js, egg.js)
export const invited = (D, to) => !!D.story?.walks?.done?.morning && TUNE.next[to] !== undefined && heroLevel(id => levelFor(D.skills?.[id] || 0)) >= TUNE.next[to];
export function reach(D, to, all = free) {
  const S = D.story; if (all || !S) return true; const h = S.home?.done || {}, w = S.walks?.done || {}, been = p => !!D.places?.[p], home = !!(S.done && (h.ride || h.door || been('home'))), out = !!(h.gate || h.walk || been('bush') || been('park'));
  switch (to) {
    case 'home': return home;
    case 'ward': return !!h.found || !home;      // one of these two is open whatever the save says
    case 'bush': return home && out;
    case 'park': return home && (S.walks ? !!w.air || been('park') : out);
    case 'road': return home && been('park');
    case 'docks': return home && docksOpen(D);
    case 'site': return home && been('road') && siteOpen(D);
    case 'station': case 'unit': return home && !!h.walk && (been(to) || invited(D, to));
    default: return true;
  }
}
// the street door of a place, from inside: open when one of the ways was that began there
export const outOf = (D, here, all = free) => all || !D.story?.done ? all || !D.story : here === 'home' ? reach(D, 'park') || !!D.story.home?.done?.found : ['station', 'unit'].includes(here) || reach(D, 'home');

// Share the same requirements across the book, first visits and return trips.
export function routeHint(D, to, level = heroLevel(id => levelFor(D.skills?.[id] || 0))) {
  const morning = D.story?.walks?.done?.morning;
  switch (to) {
    case 'site':
      return level < SITE_LEVEL && !D.lairs?.foreman?.won && !D.places?.site
        ? `Reach character level ${SITE_LEVEL} or defeat the Foreman. Enter through the street works.`
        : 'Visit the east gate at the street works.';
    case 'docks':
      return level < DOCKS_LEVEL && !D.lairs?.lord?.won && !D.places?.docks
        ? `Reach character level ${DOCKS_LEVEL} or defeat the Landlord. Use the ground floor gate at the flats.`
        : 'Take Harbour Road from the ground floor gate at the unfinished flats.';
    case 'unit': case 'station':
      if (D.places?.[to]) return 'Take the garden walk with Dad first.';
      return [level < TUNE.next[to] && `Reach character level ${TUNE.next[to]}.`, !morning && 'Continue the family story through the next morning.', 'Check the travel list at a door.'].filter(Boolean).join(' ');
    case 'park': return 'Continue the family story until Mum suggests a trip to the park.';
    case 'bush': return 'Walk with Dad in the garden, then use the garden gate.';
    case 'road': return 'Visit the park first, then check the front door at home.';
    case 'home': return 'Continue at the hospital until it is time to go home.';
    case 'ward': return 'Finish looking around at home before returning to the hospital.';
    default: return 'Finish the current visit before heading out.';
  }
}
