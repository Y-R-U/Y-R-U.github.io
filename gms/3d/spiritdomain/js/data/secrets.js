// Hidden things in plain sight. Pure data. Every dimension's city places its four (js/world/secrets.js) near `at`, on the
// street template every kit shares. `where: 'sanctum' | 'menu'` ones live outside the streets.
//   reward  { item: uniqueId } | { title } | { skill } | { pet } | { boss: bossId, title }   (a boss pays when it dies)
//   cond    { stage } domain stage reached | { relic } held | { cleared } this street beaten before | { final } Cho'roch beaten
//           | { quiet } nothing within 8 m | { count } secrets already found
//   r       reach in metres; shape [hx, hz] if it is solid
export const SECRETS = [
  // ---- 1 Ashfall Row ----
  { id: 'd1sword', dim: 1, name: 'The Ceremonial Sword', place: 'On a scorched wall in front of the cinema', at: [-7, -6.6], shape: [0.9, 0.2], reward: { item: 'ceremonialBlade' }, line: 'Not a mark of soot on it. Somebody polished it after the fire.' },
  { id: 'd1drawers', dim: 1, name: 'The Polished Drawers', place: 'In a back yard behind the high street', at: [-22, -15.5], shape: [0.6, 0.35], reward: { pet: 'rat' }, line: 'Bottom drawer. Something in there had made a nest out of receipts.' },
  { id: 'd1tapestry', dim: 1, name: 'The Unburnt Tapestry', place: 'Hung in the memorial garden', at: [-9, 18.4], shape: [0.9, 0.2], reward: { title: 'weaver' }, line: 'It shows this street, whole. There is a small dark figure in every scene.' },
  { id: 'd1demand', dim: 1, name: 'The Final Demand', place: 'Nailed to a lamp post on Cinder Lane', at: [-24, -20.6], shape: [0.25, 0.25], cond: { cleared: true }, reward: { boss: 'sbDebt', title: 'debtFree' }, line: 'FINAL DEMAND. The ink is wet. Someone has come to collect.' },
  // ---- 2 The Drowned Quarter ----
  { id: 'd2teacup', dim: 2, name: 'The Clean Teacup', place: 'On a café table by the canal', at: [11, 3.8], shape: [0.45, 0.45], reward: { skill: 'undertow' }, line: 'Still steaming. Everything else here has been underwater for years.' },
  { id: 'd2cage', dim: 2, name: 'The Dry Birdcage', place: 'In the drowned garden', at: [8, 24], shape: [0.4, 0.4], reward: { pet: 'wren' }, line: 'The door was never locked. She was only waiting for somewhere dry to go.' },
  { id: 'd2buoy', dim: 2, name: 'The Gilded Lifebuoy', place: 'Hung on the canal railings', at: [-24, 3.8], shape: [0.5, 0.2], reward: { item: 'goldenBuoy' }, line: 'Painted gold. Nobody paints a lifebuoy gold unless they mean it.' },
  { id: 'd2shirt', dim: 2, name: 'The Dry Shirt', place: 'On a washing line in a back yard', at: [21, -14], shape: [1, 0.15], cond: { quiet: true }, reward: { title: 'dryCleaned' }, line: 'Bone dry, pressed, and exactly your size.' },
  // ---- 3 Neon Mortuary ----
  { id: 'd3coffin', dim: 3, name: 'The Warm Coffin', place: 'On the south pavement, outside the florists', at: [-20, 31.4], shape: [1, 0.4], reward: { boss: 'sbPlusOne', title: 'onTheList' }, line: 'It is warm. It is warm because somebody is still in it.' },
  { id: 'd3jukebox', dim: 3, name: 'The Honest Jukebox', place: 'Outside the club on the high street', at: [-14, 3.8], shape: [0.5, 0.35], reward: { skill: 'encore' }, line: 'It plays a song nobody wrote. You know every word.' },
  { id: 'd3sign', dim: 3, name: 'The Sign With Your Name', place: 'Leaning against the club front', at: [10, -6.4], shape: [0.9, 0.2], cond: { relic: 'brokenRecord' }, reward: { title: 'headliner' }, line: 'TONIGHT ONLY. It has your name on it, spelt right.' },
  { id: 'd3cat', dim: 3, name: 'The Backwards Cat', place: 'On the pavement by the mansions', at: [44, 3.8], shape: [0.3, 0.3], reward: { item: 'luckyPaw' }, line: 'It waves the wrong way. It was waving you off, not in.' },
  // ---- 4 The Overgrowth ----
  { id: 'd4jar', dim: 4, name: 'The Moth Jar', place: 'In a back yard gone to seed', at: [-20, -13.4], shape: [0.3, 0.3], reward: { pet: 'moth' }, line: 'The lid was loose. It stayed anyway, for the light.' },
  { id: 'd4rose', dim: 4, name: 'The Perfect Rose', place: 'Behind the statue in the garden', at: [0, 25.6], shape: [0.3, 0.3], reward: { item: 'perfectRose' }, line: 'Everything here grew wrong. This grew right, and it is furious about it.' },
  { id: 'd4gnome', dim: 4, name: 'The Gnome Facing the Wall', place: 'Down the east alley', at: [12, -13], shape: [0.3, 0.3], cond: { quiet: true }, reward: { title: 'greenFingers' }, line: 'It was not sulking. It was keeping watch on the wall.' },
  { id: 'd4seeds', dim: 4, name: 'The Rattling Packet', place: 'At the west crossroads', at: [-30.5, 14.2], shape: [0.25, 0.25], reward: { skill: 'seedBomb' }, line: 'The seeds inside are rattling to get out. You can let them.' },
  // ---- 5 Last Platform ----
  { id: 'd5board', dim: 5, name: 'The Board With Your Name', place: 'In the corner of the concourse', at: [-12, 12.4], shape: [0.9, 0.3], cond: { stage: 4 }, reward: { boss: 'sbGuard', title: 'passenger' }, line: 'NOW BOARDING: you. The guard is checking tickets.' },
  { id: 'd5ticket', dim: 5, name: 'The Ticket Dated Today', place: 'At the west crossroads', at: [-35.5, 14.2], shape: [0.3, 0.3], reward: { item: 'returnTicket' }, line: 'A return. Today’s date. You do not remember buying it.' },
  { id: 'd5watch', dim: 5, name: 'The Ticking Watch', place: 'In the ice of a back yard', at: [24, -15], shape: [0.3, 0.3], reward: { skill: 'stopwatch' }, line: 'Frozen solid, and still ticking. You can hear it decide.' },
  { id: 'd5case', dim: 5, name: 'The Breathing Suitcase', place: 'Outside Left Luggage', at: [22, 3.8], shape: [0.45, 0.3], reward: { pet: 'cat' }, line: 'Air holes. A tag that says DO NOT LOSE. Someone did.' },
  // ---- 6 Slagworks ----
  { id: 'd6card', dim: 6, name: 'The Punched Card', place: 'By the time office', at: [-26.5, 3.6], shape: [0.35, 0.2], reward: { title: 'clockedIn' }, line: 'Clocked in for you at 06:00. The shift never ended.' },
  { id: 'd6ingot', dim: 6, name: 'The Cold Ingot', place: 'Among the slag heaps', at: [6, 25], shape: [0.4, 0.25], reward: { item: 'coldIngot' }, line: 'Frost on it. In here. It is the coldest thing for a mile.' },
  { id: 'd6ladle', dim: 6, name: 'The Golden Ladle', place: 'On the east side street', at: [26.4, 13.2], shape: [0.45, 0.3], reward: { skill: 'pour' }, line: 'Full of something gold that pours like light, not metal.' },
  { id: 'd6lamp', dim: 6, name: 'The Spark in the Lamp', place: 'In the corner of the yard', at: [-11, 12.6], shape: [0.25, 0.25], cond: { quiet: true }, reward: { pet: 'wisp' }, line: 'One spark that will not go out. It has been waiting for someone who would not put it out.' },
  // ---- 7 Saint Vesper's ----
  { id: 'd7chair', dim: 7, name: 'The Polished Wheelchair', place: 'Outside A&E', at: [36.5, 3.8], shape: [0.45, 0.45], reward: { boss: 'sbMatron', title: 'lightsOut' }, line: 'Facing the wall. Polished. Somebody is still on her rounds.' },
  { id: 'd7glass', dim: 7, name: 'The Unbroken Window', place: 'Propped before the cathedral', at: [-5.7, -3], shape: [0.8, 0.2], reward: { title: 'saintOfNothing' }, line: 'Stained glass, not a crack in it. The saint in it is you.' },
  { id: 'd7hymn', dim: 7, name: 'The Silent Hymn Book', place: 'Among the graves', at: [-13, 21.6], shape: [0.3, 0.3], reward: { skill: 'hymn' }, line: 'Open at a hymn with no words. You hum it anyway.' },
  { id: 'd7candle', dim: 7, name: 'The Upside-Down Candle', place: 'Down the east alley', at: [12, -14.5], shape: [0.2, 0.2], reward: { item: 'invertedCandle' }, line: 'It burns downwards, into the ground, quite happily.' },
  // ---- 8 The Carnival That Stayed ----
  { id: 'd8kennel', dim: 8, name: 'The Kennel', place: 'On the south pavement by the animal sheds', at: [24.5, 31.6], shape: [0.6, 0.45], cond: { count: 12 }, reward: { pet: 'dog' }, line: 'A collar with your name on it. He knows what you have been looking for.' },
  { id: 'd8bell', dim: 8, name: 'The Bell That Rings Itself', place: 'In a back yard', at: [-24, -14], shape: [0.4, 0.4], reward: { boss: 'sbTwin', title: 'ringTheBell' }, line: 'DING. Nobody swung the hammer. Somebody very large is pleased.' },
  { id: 'd8fortune', dim: 8, name: 'The Printed Fortune', place: 'Outside Madame Zola’s', at: [22, 3.8], shape: [0.35, 0.3], reward: { title: 'fortunate' }, line: 'Already printed. YOU WILL FIND THIS. It is right so far.' },
  { id: 'd8eye', dim: 8, name: 'The Glass Coconut', place: 'In the corner of the fairground square', at: [10.5, 12.6], shape: [0.3, 0.3], reward: { item: 'glassEye' }, line: 'Not a coconut. An eye, and it saw you first.' },
  // ---- 9 Inverted Heights ----
  { id: 'd9desk', dim: 9, name: 'The Desk the Right Way Up', place: 'By the bank', at: [16, -6.4], shape: [0.6, 0.4], reward: { skill: 'audit' }, line: 'Everything else here hangs. This desk stands. It has paperwork for you.' },
  { id: 'd9plant', dim: 9, name: 'The Plant Growing Up', place: 'In the hanging garden', at: [-12, 25.6], shape: [0.3, 0.3], cond: { stage: 3 }, reward: { title: 'rightWayUp' }, line: 'It grows towards the sky. It is the only thing here that remembers where that is.' },
  { id: 'd9case', dim: 9, name: 'The Briefcase of Dry Ink', place: 'In a back yard', at: [-30, -15], shape: [0.45, 0.3], reward: { item: 'redPen' }, line: 'Every pen inside is red. Every line drawn with them was final.' },
  { id: 'd9stamp', dim: 9, name: 'The Stamp: APPROVED', place: 'On the south pavement', at: [30.5, 31.6], shape: [0.3, 0.3], reward: { boss: 'sbCounter', title: 'approved' }, line: 'APPROVED. Every form needs a second signature. Here it comes.' },
  // ---- 10 The Folded Throne ----
  { id: 'd10crown', dim: 10, name: 'The Child’s Crown', place: 'Beside the dais', at: [11, -4.6], shape: [0.3, 0.3], reward: { item: 'childsCrown' }, line: 'Paper and foil. It fits. It was always going to fit.' },
  { id: 'd10crane', dim: 10, name: 'The Paper Bird', place: 'At the west crossroads', at: [-26, 14.2], shape: [0.25, 0.25], reward: { title: 'unfolded' }, line: 'Folded from a page of the city’s map. You unfold it. The street on it is whole.' },
  { id: 'd10door', dim: 10, name: 'The Door in the Floor', place: 'In the sunken court', at: [-8, 22], shape: [0.6, 0.6], reward: { skill: 'fold' }, line: 'It opens onto more floor. You fold it shut again, and something folds with it.' },
  { id: 'd10chair', dim: 10, name: 'Your Empty Chair', place: 'In a back court', at: [20, -14], shape: [0.45, 0.45], cond: { final: true }, reward: { title: 'heirApparent' }, line: 'Your size. Your coat on the back. He was keeping it warm.' },
  // ---- the Sanctum ----
  { id: 'sBrazier', dim: 0, where: 'sanctum', name: 'The Cold Brazier', place: 'At the edge of the Sanctum', at: [-6.2, 4.2], reward: { item: 'emberOfHome' }, line: 'A fourth brazier, burning blue, giving no heat at all. It gives something else.' },
  { id: 'sStone', dim: 0, where: 'sanctum', name: 'The Loose Flagstone', place: 'Before the seer’s stone', at: [1.6, -3.1], cond: { count: 10 }, reward: { pet: 'crane' }, line: 'Light under it. And a paper bird, folded from every map you walked.' },
  // ---- the menus ----
  { id: 'mLogo', dim: 0, where: 'menu', name: 'The Patient Logo', place: 'On the title screen', reward: { title: 'persistent' }, line: 'You kept knocking. It let you in.' },
  { id: 'mDark', dim: 0, where: 'menu', name: 'The Darkness Setting', place: 'In the settings', reward: { item: 'dimmerSwitch' }, line: 'You let it all the way in. It left you something.' },
];
export const SECRET = Object.fromEntries(SECRETS.map((s) => [s.id, s]));
export const secretsOf = (dim) => SECRETS.filter((s) => s.dim === dim && !s.where);
export const REACH = 2.2;
export const NO = { stage: 'Not yet. It is still waking up.', relic: 'It wants something you do not carry.', cleared: 'It waits for whoever beat this street.', final: 'It is not yours. Not yet.', quiet: 'Not while they are watching.', count: 'It does not trust you yet.' };
// The codex groups: ten dimensions, then the Sanctum and the menus.
export const GROUPS = [...Array.from({ length: 10 }, (_, i) => i + 1), 'sanctum', 'menu'];
export const groupOf = (s) => s.where || s.dim;
