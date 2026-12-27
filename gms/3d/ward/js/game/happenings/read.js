// Things with writing on them. Hold the button and the hero reads it out. Over there the same board says something else, and nobody has ever remarked on it.
// [thing, reality, over there]; a function gets { deeds, n: players in the band, played }
import { swanHere, known } from '../../places/park/tonight.js';
const GWEN = 'parkbench', BENCH = i => ['"In memory of Gwen, who loved this view."', ['"For Gwen, who sat here first."', '"For Gwen. Please do not bite the bench."', '"For Gwen, who could never decide."', '"Reserved. She knows."'][i % 4]];
const TEXT = {
  park: {
    parksign1: ['"Jubilee Park. You are here." Somebody has added: "Still?"', q => q.swan ? '"The Lost Property. Not tonight. Please do not ask her why."' : q.played ? '"The Lost Property. Every night now. Bring your own chair."' : q.n > 4 ? '"TONIGHT. The Lost Property. At the bandstand. Bring your own chair."' : q.n ? `"Wanted for the bandstand: ${['nobody', 'four', 'three', 'two', 'one'][q.n]} more. Must have own noise."` : '"Wanted for the bandstand: anybody. Must have own noise."'],
    parksign2: ['"Mulga Creek Bush Walk, through this gate." There is an arrow. There is also a different arrow.', '"The woods, through this gate. The woods have been told about you."'],
    parksign3: ['"Keep off the roses. They bite. The Gardener."', '"Keep off the gardener. He was a rose."'],
    parksign4: [q => '"Duck pond. Depth: knee. Mud: also knee."' + (q.known ? ' Somebody has added: "Swan: do not."' : ''), q => q.swan ? '"Pond. Depth: she has it back." The bit about the rat has been crossed out.' : '"Pond. Depth: we lowered a rat. The rat says fine."'],
    parksign5: ['"Playground. Grown-ups must take turns too."', '"Playground. Take turns. Take somebody else\'s if you are quick."'],
    parksign6: ['"Please do not feed the ibis. They have enough already."', q => q.swan ? '"The Emperor is not hiding. He is resting behind something."' : '"Please do not feed His Majesty by hand. Hands are not on the menu. Today."'],
    parksign7: ['"Hedge maze. The middle is worth it."', '"Hedge maze. The middle has moved."'],
    swansign1: ['"Swan. It is not ours. Please do not introduce yourself. The Gardener."', q => q.won && !q.swan ? '"Quiet, please. Except the waltz. She did not say please about the waltz."' : '"Quiet, please. She has asked nicely. That was the nicely."'],
    lifering1: ['"For emergencies." Somebody has written underneath: "define emergencies".', '"For throwing. Not for giving back."'],
    drinkfountain1: ['"Drinking water." It says so three times. That is twice more than I needed.', '"Not wine. We have all checked."'],
  },
  bush: {
    mapboard1: ['"Mulga Creek Walk. Loop 160 metres. Easy." Somebody has crossed out Easy, and somebody else has put it back.', '"You are here. So are they."'],
    infoboard1: ['"Who lives here? Magpie, wallaby, skink, black bear. Leave them be and they will do the same for you."', '"Who lives here? We would rather not say. He reads this."'],
    infoboard2: ['"Steep edge. Stay behind the rail."', '"Edge. It started it."'],
    trailsign1: ['"Lookout, 60 metres." I would have said more.', '"Lookout. Look behind you as well."'],
    trailsign2: ['"Creek one way, lookout the other." It wobbles between them.', '"Left. Or, if you are followed, left faster."'],
    trailsign3: ['"Lookout, 60 metres." Again. It was 60 metres at the last one.', '"60 paces. Whose paces is not our business."'],
    trailsign4: ['"Loop walk, 50 metres." You end up where you were. It is quite honest about it.', '"Back the way you came. It is longer now."'],
    trailsign5: ['"Park, 5 minutes."', q => q.n ? '"Park. Follow the noise."' : '"Park. It used to have music."'],
    cairn1: ['A heap of stones, each on top of a bigger one. The top one has "sorry" on it, in biro.', 'A heap of stones. One of them is counting the others.'],
    picnic1: ['Carved in the table: "Baz woz here." Under it, neatly: "was".', 'Carved in the table: "Baz is still here."'],
    logbench1: ['Scratched in the bench: "G + H, 1994." My dad\'s a Graham. My mum\'s a Helen. I\'m not going to ask.', 'Scratched in the bench: "Somebody sat on me. I sat still."'],
  },
  road: {
    roadsign2: ['A picture of somebody digging. Or having trouble with an umbrella.', 'A picture of somebody burying something. He looks up when you do.'],
    roadsign1: ['"Road closed." It has been closed so long there is moss on the O.', '"Road closed. Road not sorry."'],
    roadsign3: ['"Detour." The arrow points at a hedge.', '"Detour. Everybody who took it is fine now."'],
    roadsign4: ['"Footpath open, please keep to the planks. Council Works Dept."', '"Keep to the planks. The planks keep to you."'],
    roadsign7: ['"Site entry. Hard hats, please. Kettle is not for tools."', '"Site entry. No hat, no head. Kettle is not for you."'],
    portaloo1: ['"Engaged. Knock anyway."', '"Engaged. Married, now. Two children."'],
    letterbox1: ['On the letterbox: "No junk mail." It is full of junk mail.', 'On the letterbox: "No hands."'],
    letterbox2: ['"Beware of the dog." Under it, smaller: "He is very old. Beware of falling over him."', '"Beware of the dog. The dog wrote this."'],
    letterbox3: ['"The Pruitts." Somebody has polished it. Today.', '"She knows." That is all it says.'],
    letterbox4: ['There is a card in the slot: "We called while you were out." It is addressed to a gnome.', q => q.deeds.grout ? '"Mr Grout is back from his travels and is not receiving."' : '"Mr Grout is out."'],
  },
};
// written on one side only
const FRONT = /^(parksign|swansign|roadsign|infoboard|mapboard)/;
export default {
  id: 'read', places: Object.keys(TEXT),
  create(C, s) {
    if (!TEXT[C.here]) return null; const T = { ...TEXT[C.here] }; if (C.here === 'park') for (let i = 1; i <= 16; i++) T[GWEN + i] = BENCH(i); s.seen ||= {}; const list = Object.keys(T).filter(id => C.sim.get(id)); let look = 0, now = null, busy = 0; const p = C.player.pos;
    const text = id => { const q = T[id][C.real ? 0 : 1], b = C.state('band'); return typeof q === 'function' ? q({ deeds: C.deeds, n: (C.state('lost').in || []).length, played: !!b.played, swan: swanHere(C.game.save.data), known: known(C.game.save.data), won: C.game.save.data.lairs?.swan?.won || 0 }) : q; }, benches = () => Object.keys(s.seen).filter(k => k.startsWith('r:' + GWEN)).length;
    return {
      offer() { return now && busy <= 0 && C.free() && !C.fight.engaged ? { text: 'Read it', icon: 'read', need: 0.35, low: true, at: now, done() { const id = now.id, l = text(id), k = (C.real ? 'r:' : 'm:') + id; C.game.remark(l, 'read', 0); busy = 3; if (s.seen[k]) return; s.seen[k] = 1; C.save(); C.game.tell('read', { id, real: C.real }); if (C.real && id.startsWith(GWEN)) s.bench = (s.bench || 0) + 1; } } : null; },
      update(dt) {
        busy -= dt; if ((look -= dt) > 0) return; look = 0.2; now = null; let best = 1.75; for (const id of list) { const e = C.sim.get(id); if (e.state !== 'here' || e.step > 1 || FRONT.test(id) && (p.x - e.x) * Math.sin(e.rot) + (p.z - e.z) * Math.cos(e.rot) < 0.1) continue; const d = C.far(e.x, e.z); if (d < best && C.facing(e.x, e.z, 0.7)) { best = d; now = e; } }
        if (C.here !== 'park' || !C.calm()) return; const n = benches(); if (n === 2) C.think('gwen2', "That one's for Gwen as well."); if (n >= 4) { C.think('gwen4', 'Four benches, four views, all Gwen. She must have been hard to please.'); C.merv('gwen', "You've been reading the benches. Gwen. My wife. She never could decide which view, so I stopped asking and did them all."); }
      },
      leave() {},
    };
  },
};
