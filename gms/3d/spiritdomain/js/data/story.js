// Every line the game speaks outside a fight. A line is [who, text]; who '' is narration. Keep them short.

// A new save wakes in Ashfall Row. `at` is seconds from the start; `light` is when the wardlight catches.
export const OPENING = {
  light: 7.2, wake: 8.4, end: 25,
  lines: [
    { at: 0.8, who: '', text: 'The city went out in one night.', dur: 3 },
    { at: 4.0, who: '', text: 'Nobody heard it go. It folded, the way you fold a letter nobody wanted.', dur: 3.2 },
    { at: 8.2, who: '', text: 'You woke with a light in your hands.', dur: 3 },
    { at: 11.8, who: 'A voice in the dark', text: 'Oh good. Another one. Mind the lamp posts. They bite now.', dur: 3.6 },
    { at: 16.2, who: '', text: 'It is called a wardlight. Push the dark back with it,', dur: 3 },
    { at: 19.4, who: '', text: 'or be forgotten with everything else.', dur: 3 },
  ],
};

// Spoken after the dimension's name plate on every run into it.
export const ARRIVAL = {
  1: [['', 'Everything is still where it was. Nothing is where it was.'], ['A voice in the dark', 'Shops shut at eight. Nobody told the shoppers.']],
  2: [['', 'The canals got into the streets. The streets did not mind.'], ['Someone, far off', 'Do not drink it. Do not let it drink you.']],
  3: [['', 'Last orders, rung every minute, for ever.'], ['A bouncer’s voice', 'Name not on the list. Name not on anything, any more.']],
  4: [['', 'The garden got out and kept going.'], ['Someone in the hedge', 'Do not stand still. The roses take it personally.']],
  5: [['', 'Every train delayed. Every passenger stayed.'], ['A tannoy', 'We apologise for the delay. We apologise for the delay. We apol—']],
  6: [['', 'The furnaces never went out. Something keeps feeding them.'], ['A shout over the noise', 'Shift started a year ago. Clock in or get poured.']],
  7: [['', 'A hospital grown into a cathedral. Both still taking patients.'], ['A whisper from a pew', 'Visiting hours are over. Visit anyway. Quietly.']],
  8: [['', 'One more go. One more go. One more go.'], ['A hoarse barker', 'Everyone’s a winner. Nobody leaves.']],
  9: [['', 'The towers hang from the ground. The paper falls upwards.'], ['A clerk, upside down', 'Please hold. Your soul is important to us.']],
  10: [['', 'Everything he took, folded into one room.'], ['', 'Nine cities in the walls. One chair.'], ['Cho’roch', 'Come in, little light. Wipe your feet.']],
};

// At most two per dimension, keyed by the stage the domain has just reached.
export const EXPAND = {
  1: { 2: ['', 'A shop light flickers on as you pass. Then thinks better of it.'], 5: ['A voice in the dark', 'You’re making it awfully bright for a funeral.'] },
  2: { 2: ['', 'Something under the water turns to follow your light.'], 4: ['Someone, far off', 'The tide went out. It isn’t supposed to do that here.'] },
  3: { 2: ['', 'A sign buzzes your name. Spelled wrong.'], 5: ['A bouncer’s voice', 'Lights up. Worst thing for business.'] },
  4: { 3: ['', 'The weeds lean away from your light, embarrassed.'] },
  5: { 2: ['', 'The board shows your stop. Then every stop. Then none.'], 4: ['A tannoy', 'This light is not in service. Please do not board the light.'] },
  6: { 3: ['A shout over the noise', 'Oi. That glow is non-regulation.'] },
  7: { 2: ['', 'The candles lean towards you. One of them sighs.'], 5: ['A whisper from a pew', 'Someone has been praying for that. For a very long time.'] },
  8: { 2: ['', 'The carousel stops for the first time in a year. Then starts again, sulking.'] },
  9: { 3: ['A clerk, upside down', 'That expansion was not budgeted.'], 5: ['', 'For a moment the right way up feels wrong.'] },
  10: { 2: ['', 'A street from Ashfall Row, folded into a wall. You know that bin.'], 5: ['Cho’roch', 'Closer. I have kept your chair warm.'] },
};

// The street is won: what was left behind, then Cho'roch, who is always listening.
export const CLEAR = {
  1: [['', 'The Landlord comes down like a condemned house.'], ['Cho’roch', 'Evicted? How rude. I have other houses.']],
  2: [['', 'The water lets go of the streets.'], ['Cho’roch', 'Drain one canal. The rest remember you.']],
  3: [['', 'The music stops. The silence is enormous.'], ['Cho’roch', 'I liked that song. I will make another.']],
  4: [['', 'The garden lies down.'], ['Cho’roch', 'Prune all you like. I keep the roots.']],
  5: [['', 'The last train leaves. Empty, finally.'], ['Cho’roch', 'You are running late, little light. Keep running.']],
  6: [['', 'The furnaces go out one by one, like eyes closing.'], ['Cho’roch', 'Cold now. That was my foundry.']],
  7: [['', 'The congregation is unpicked. They thank you, in pieces.'], ['Cho’roch', 'I kept them safe. You let them go cold.']],
  8: [['', 'The big wheel stops. Nobody gets off. Nobody needs to.'], ['Cho’roch', 'Show’s over. Mine isn’t.']],
  9: [['', 'The books close. The towers settle the right way up.'], ['Cho’roch', 'Balanced? Nothing about you balances.']],
  10: [['', 'The fold lets go.']],
};

// Lieutenants whose intro has no line of their own (the rest speak from js/data/lieutenants*.js).
export const LT_LINE = { landlord: 'Rent’s due. Cho’roch owns the freehold, and you are in arrears.' };

// Survivors (js/data/survivors.js): seen = when they appear, rescue = when you reach them, home = in the Sanctum.
export const SURVIVOR = {
  okafor: { seen: 'Someone’s behind that stall.', rescue: 'You’ve got a light. I’ve got a shop. Well. A table.', home: 'Everything’s second hand. Including me.' },
  pip: { seen: 'A small voice: “Is it gone?”', rescue: 'I wasn’t scared. I was hiding professionally.', home: 'Sergeant Hollis says I’m on watch. I’m watching.' },
  dev: { seen: 'Someone is hammering on a drowned van.', rescue: 'Cheers. Got a hammer? No? I’ll find one. I’ll find several.', home: 'Bring me anything. I’ll hit it till it’s better.' },
  hollis: { seen: 'A man in a helmet, guarding nothing.', rescue: 'Light, is it? Good. I’ll take the gate.', home: 'Nobody gets in. Nobody’s tried. Still.' },
  wren: { seen: 'An old woman, waiting as if she booked you.', rescue: 'Ah. You again. You don’t remember. That’s all right.', home: 'You’ve been here before. You just don’t remember the other times.' },
  thistle: { seen: 'Someone is reading by the light of a fungus.', rescue: 'Mind the books. Somebody has to write down what we lost.', home: 'Every secret you find, I file. Alphabetically. Then by dread.' },
  pennyworth: { seen: 'A ticket inspector, frozen mid-punch.', rescue: 'Ticket? No, no, go on. I think we’re past tickets.', home: 'Still punching tickets. Habit. A very small habit.' },
  rosa: { seen: 'Someone is shovelling coal into nothing.', rescue: 'Shift’s over? First time in a year. Where’s the tea?', home: 'Somebody put the kettle on. Somebody. Anybody.' },
  agnes: { seen: 'A nurse, still doing her rounds.', rescue: 'Hold still. No, you’re fine. I’m the one who isn’t.', home: 'Plasters, plasters, plasters. It’s all I’ve got.' },
  coco: { seen: 'A clown, hiding under a clown.', rescue: 'Thanks! Don’t look at my shoes. They look back.', home: 'I can juggle three things. I used to juggle four. We don’t talk about four.' },
  vance: { seen: 'A man in a suit, filing the rain.', rescue: 'Rescued. Noted. I’ll enter it the right way up.', home: 'The numbers are calmer here. So am I.' },
  page: { seen: 'A boy in livery, holding a door to nowhere.', rescue: 'He made me hold the door. For ever. Can I stop now?', home: 'I don’t hold doors any more. I sit by them.' },
};

// Endless (js/data/endless.js). {n} is the depth.
export const ENDLESS_LINES = {
  arrive: [['', 'Depth {n}. The city folds again, in a different order.'], ['', 'Depth {n}. You have walked these streets. They have not walked you.'], ['', 'Depth {n}. Same streets. Wrong way round.']],
  echo: [['Cho’roch', 'Still here? So am I.'], ['Cho’roch', 'You broke my coat. I have other coats.'], ['Cho’roch', 'Deeper, little light. There is always deeper.'], ['Cho’roch', 'I folded this one just for you.']],
  clear: [['', 'Depth {n} is quiet. For now.']],
};

export const fill = (text, n) => text.replace('{n}', n);
