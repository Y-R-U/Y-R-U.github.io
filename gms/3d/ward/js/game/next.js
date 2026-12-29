// Where the story goes on, in one plain line for the book. Read from the save, never guessed. No page, no three.js: Node can test it.
// D: save.data.   here: id of the place.   Returns { text, to } (to: the place whose door leads on, or null) or null
import { siteOpen } from './reach.js';
const WAY = { bush: 'through the garden gate', park: 'by the front door', road: 'by the front door', ward: 'by the front door' };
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
  if (been('road') && !been('site') && siteOpen(D)) return { to: 'road', text: 'The unfinished flats, behind the street works. Somebody has left the gate open' };
  return { to: null, text: 'Wherever you like. Bush, park, street works: you know the doors' };
}
