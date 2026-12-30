// Where a door can lead besides the place behind it: everywhere the hero has been. No page, no three.js: Node can test it.
import { nextTo } from './next.js';
import { invited, routeHint } from './reach.js';
export const NAMES = { home: 'Home', ward: 'To the hospital', bush: 'To the bush walk', park: 'To the park', road: 'To the street works', station: 'Visit the police station', unit: 'Visit the garden unit', site: 'To the unfinished flats', docks: 'To the shipping docks' };
const ORDER = ['home', 'park', 'bush', 'road', 'site', 'docks', 'ward', 'station', 'unit'];
// where one arrives, coming from `from`
export const spawnOf = (to, from) => to === 'home' ? from === 'bush' ? 'gate' : 'frontDoor' : to === 'ward' ? 'door' : to === 'park' ? from === 'bush' ? 'backgate' : 'gate' : to === 'bush' ? from === 'park' ? 'gate' : 'start' : to === 'road' ? from === 'site' ? 'flats' : 'start' : to === 'site' || to === 'docks' ? 'start' : 'front';
// doors: those at this spot, the usual one first. Their own ways come first and keep their words; the rest are places he has been to.  -> [{ to, at, text, next }]
export function waysFrom(D, here, doors) {
  const l = doors.map(d => ({ to: d.to, at: d.at, text: d.way || NAMES[d.to] || d.text })), S = D.story, goal = nextTo(D, here);
  for (const to of ORDER) { if (to === here || !D.places?.[to] && !(['station', 'unit'].includes(to) && invited(D, to)) || l.some(q => q.to === to)) continue; if (to === 'ward' && S?.done && !S.home?.done?.found) continue; if ((to === 'station' || to === 'unit') && S?.done && !S.home?.done?.walk) continue; l.push({ to, at: spawnOf(to, here), text: NAMES[to] }); }
  // the step that comes next, or the first door on the way to it
  const i = l.findIndex(q => q.to === goal); if (i >= 0) l[i].next = true; else if (goal && goal !== here) { const h = l.find(q => q.to === 'home'); if (h) h.next = true; } return l;
}

// Keep previews separate from playable routes. A preview has no spawn point.
export function travelList(D, here, doors, barred, includeTrips) {
  const choices = includeTrips ? waysFrom(D, here, doors) : doors.map(d => ({ ...d, text: d.way || d.text }));
  function preview(to, text, locked) {
    if (!choices.some(q => q.to === to)) choices.push({ to, text, locked });
  }
  for (const d of barred) {
    if (d.lift) preview('lift', 'Hoist', 'Find the hoist key upstairs. Ask Nev about it.');
    else preview(d.to, d.way || NAMES[d.to] || d.text, routeHint(D, d.to));
  }
  if (includeTrips) for (const to of ORDER) {
    if (to !== here && !choices.some(q => q.to === to)) preview(to, NAMES[to], routeHint(D, to));
  }
  return choices;
}
