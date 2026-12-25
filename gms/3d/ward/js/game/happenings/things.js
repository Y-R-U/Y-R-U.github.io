// Small things that somebody has lost, and who is glad of them. Plain data and one rule; no page, no three.js: Node can test it.
// to: where it belongs. box: the lost property on the bandstand in the park; merv; chess: the stone table under the fig
export const THINGS = [
  { id: 'comb', to: 'box', name: 'comb', see: "There's a comb in the grass. It's lost a few teeth.", up: "I'll take it with me. Merv's got a box for lost things, on the bandstand." },
  { id: 'bell', to: 'box', name: 'bell', see: 'A bicycle bell. Just the bell.', up: "It still rings. I've checked. I've checked twice." },
  { id: 'glove', to: 'merv', name: 'glove', see: "Somebody's dropped a glove. A gardening one. Left hand.", up: "It's stiff with mud. Somebody's been fond of this." },
  { id: 'tin', to: 'box', name: 'tin', see: "There's a tin over there. The sort that rattles.", up: 'Dried peas. I think. Nobody should open that.' },
  { id: 'hose', to: 'box', name: 'hose', see: 'A funnel on a bit of hose. That was somebody\'s idea.', up: "I blew in it. I'm not proud of the noise." },
  { id: 'knight', to: 'chess', name: 'knight', see: "That's a chess piece. A horse, lying on its side.", up: 'It only goes round corners. Somewhere a game has stopped.' },
  { id: 'lid', to: 'box', name: 'lid', see: 'A saucepan lid, and no saucepan.', up: "Mum's going to ask. It isn't ours. I looked." },
];
export const THING = Object.fromEntries(THINGS.map(t => [t.id, t])), BAND = THINGS.filter(t => t.to === 'box').map(t => t.id), OUTDOORS = ['home', 'bush', 'park', 'road'];
export const fresh = () => ({ got: 0, next: null, at: null, pocket: [], in: [] });
// the next one, if there is one and it is time. s: the saved part, see fresh()
export function due(s, place, clock) { const t = THINGS[s.got]; return t && !s.at && s.next !== null && clock >= s.next && OUTDOORS.includes(place) && s.pocket.length < 4 ? t : null; }
export const players = s => BAND.filter(id => s.in.includes(id)), complete = s => players(s).length === BAND.length;
