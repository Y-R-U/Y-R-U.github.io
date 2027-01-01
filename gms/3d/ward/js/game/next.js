// Where the story goes on, in one plain line for the book. Read from the save, never guessed. No page, no three.js: Node can test it.
// D: save.data.   here: id of the place.   Returns { text, to } (to: the place whose door leads on, or null) or null
import { siteOpen, docksOpen } from './reach.js';
import { heroLevel } from './level.js';
import { levelFor } from './skills.js';
import { TUNE } from './tuning.js';
const WAY = { bush: 'through the garden gate', park: 'by the front door', road: 'by the front door', station: 'by the front door', unit: 'by the front door', site: 'behind the street works', ward: 'by the front door' };
const go = (here, to, name, more) => ({ to, text: here === to ? `You are there. ${more}` : here === 'home' ? `${name}, ${WAY[to]}. ${more}` : to === 'home' ? `Home. ${more}` : `${name}, from home, ${WAY[to]}. ${more}` });
// the place the next step is in, or null if there is none or it is here
export function nextTo(D, here) { const n = nextLine(D, here); return n?.to && n.to !== here ? n.to : null; }
export function nextLine(D, here) {
  const S = D.story, h = S?.home?.done || {}, w = S?.walks?.done || {}, been = p => !!D.places?.[p]; if (!S?.done) return null;
  if (!h.leave) return { to: null, text: 'Nowhere yet. Tidy up, talk to people. Dr Bello has a word for you in a minute' };
  if (!h.ride && !been('home')) return go(here, 'home', 'Home', 'Your dad is by the doors');
  if (!h.found) return go(here, 'home', 'Home', 'Have a look round. Somebody will want you');
  if (!h.walk) return go(here, 'home', 'Home', 'Your dad has something to say, out in the garden');
  if (!w.call) return !been('bush') ? go(here, 'bush', 'The bush', 'Or stay about the house: it gets late, and your mum will call you') : go(here, 'home', 'Home', 'Stay a minute, your mum will call you in for the night');
  if (!w.thursday) return go(here, 'ward', 'The hospital', 'It is Thursday. You have an appointment');
  if (!w.air) return go(here, 'home', 'Home', 'Your mum has a place in mind for you');
  if (!w.merv) return go(here, 'park', 'The park', 'Somebody there looks after the roses');
  if (!w.bin) return go(here, 'park', 'The park', 'Try the big lawn in the middle');
  if (!been('road')) return go(here, 'road', 'The street works', 'The door is open now');
  if (!w.morning) return go(here, 'home', 'Home', 'Sit still for a minute. It has been a long day');
  if (!been('bush')) return go(here, 'bush', 'The bush', 'You have not been');
  if (here !== 'site' && been('road') && !been('site') && siteOpen(D)) return { to: 'road', text: 'The unfinished flats, behind the street works. Somebody has left the gate open' };
  // Harbour Road can open on level alone while the player is still exploring the flats.
  const on = after(D, been, here);
  if (here === 'site' && on?.[0] === 'site' && !D.lairs?.lord?.won) return go(here, ...on);
  if (docksOpen(D) && !been('docks') && here !== 'docks') return { to: here === 'site' ? 'docks' : 'site', text: 'Shipping docks. Take Harbour Road from the ground floor gate at the unfinished flats' };
  if (here === 'docks' && !D.docks?.signed) return { to: 'docks', text: 'Look for the tally board by the yellow gate. They are a shipment short' };
  if (here === 'docks' && !D.docks?.paid) return {to:'docks',text:D.docks?.wound
    ? 'Back at berth nine, put the clock crate right and report to the tally board'
    : 'Over there, wind the clock in the west stack. Look for the crate with a gold diamond'};
  if (here === 'docks' && !D.lairs?.harbour?.won) return {to:'docks',text:'In the dark, follow the middle lane north to the ship. Ring the Harbour Master’s bell. Dodge the marks, then strike while his claws are down.'};
  if (on) return go(here, ...on);
  return { to: null, text: 'Wherever you like. Bush, park, street works: you know the doors' };
}

// what is on once the story is told, the first that suits the hero. Each stands until it is done
const FULL = 5;
function after(D, been, here) {
  const hero = heroLevel(id => levelFor(D.skills?.[id] || 0)), N = TUNE.next, won = id => D.lairs?.[id]?.won > 0, B = D.happen?.beside || {}, lost = B.lost || {}, pocket = lost.pocket || [], band = B.band || {}, dark = B.complaint?.dark || 0, slip = B.slipper?.step || 0, egg = B.egg?.step || 0, top = D.site || {};
  const PARK = ['park', 'The park'], SITE = ['site', 'The unfinished flats'], up = been('site') || here === 'site', flats = [
    [up && !top.key, ...SITE, 'The hoist wants a key. It is one floor up, in the bowl with the fruit'],
    [up && !top.top, ...SITE, 'There is a floor above that one, and nobody has been up to look'],
    [up && !won('lord') && hero >= N.lord, ...SITE, 'Somebody on the top floor has saved himself a chair. He says it is all his'],
  ];
  const station = [slip < 3 && hero >= N.station, 'station', 'The police station', ['They have got a slipper with your name in it. It is not empty', 'Somebody lives in your slipper. It would be polite to knock', 'Your slipper is free again. Somebody has to sign for it'][slip]];
  const unit = [!egg && hero >= N.unit, 'unit', 'The garden unit', 'Walter is waiting for an egg. It is three days late'];
  const l = [
    ...(here === 'site' ? flats : []),
    // A stray find should not hide the next step of an errand already under way.
    ...(here === 'station' ? [station] : []),
    ...(here === 'unit' ? [unit] : []),
    ...[['The egg wants a night somewhere warm. Walter says you have got a kitchen', 'unit', 'The garden unit'], ['There is an egg by the fridge. It could do with warm hands', 'home', 'Home'], ['There is somebody new by the fridge. She is quite yellow', 'home', 'Home'], ['Somebody in your pocket is expected there. She is late already', 'unit', 'The garden unit']].map(([text, to, name], i) => [egg === i + 1, to, name, text]),
    ...(slip > 0 ? [station] : []),
    [been('park') && pocket.some(id => id !== 'glove' && id !== 'knight'), ...PARK, 'You are carrying other people\'s things about. There is a box for that, on the bandstand'],
    [been('park') && pocket.includes('glove'), ...PARK, 'Somebody there gardens with one cold hand'],
    [been('park') && pocket.includes('knight'), ...PARK, 'There is a stone table with a game on it, one horse short'],
    [!won('hose') && hero >= N.hose, 'home', 'Home', 'The tap by the lawn drips. It has started to sound like counting'],
    [lost.in?.length >= FULL && !band.played, ...PARK, 'Somebody has been practising on the bandstand. It would be rude not to come'],
    [!won('swan') && dark >= FULL && hero >= N.swan, ...PARK, 'Somebody is waiting at the bandstand. Somebody tall'],
    station,
    [!won('log') && hero >= N.log, 'bush', 'The bush', 'Three old logs, off the track. One of them was further left yesterday'],
    unit,
    [!won('foreman') && hero >= N.foreman && been('road'), 'road', 'The street works', 'The mixer has been on its lunch break for a while now'],
    ...(here === 'site' ? [] : flats),
    [!won('swan') && dark > 0 && dark < FULL, ...PARK, 'The lanterns over the bandstand are going out, one at a time. Nobody has said anything'],
    [lost.got > 0 && lost.in?.length < FULL, ...PARK, 'People keep losing things round here. The box on the bandstand has room for more'],
    [been('park') && !D.shop?.bought && (D.hero?.bag?.coins || 0) >= 100, ...PARK, 'There are prices on Merv\'s crate, and you have got coins'],
  ];
  const i = l.findIndex(q => q[0]); return i < 0 ? null : l[i].slice(1);
}
