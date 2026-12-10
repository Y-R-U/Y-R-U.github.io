// H3 the human side (Sandbox only; docs/HUMANS.md). Named humans: character JSON presets for js/actors/human.js
// (normaliseState fills every gap), their spot in the Glasshouse or the Lullaby Rest corridor, and their lines.
// Lines run in tiers: a talk on a new game day raises the tie by one, and the tie picks the tier.

const look = (o) => ({ v: 2, type: o.kind, ...o });

export const HUMANS = {
  mari: {
    name: 'Mari Okafor', role: 'Keeps the Glasshouse', kind: 'liver', hue: 32, voice: 'Low and warm, unhurried, laughs before the punchline.',
    look: look({ kind: 'liver', body: { gender: -0.85, age: 0.75, weight: 0.85, muscle: 0.4, belly: 0.6, bust: 0.7, hips: 0.7, butt: 0.6, firmness: 0.5, height: -0.1, double_chin: 0.3 },
      face: { cheeks: 0.5, lips: 0.3, nose_width: 0.3, jaw_width: 0.1 }, posture: 0.5,
      skin: { tex: 'skin_dark', tone: '#ffffff' }, eyes: '#3d2a1a',
      hair: { id: 'hair_afro01', color: '#d8d4cc', color2: '#d8d4cc', mode: 'solid' },
      under: { id: 'under_bra_briefs', tint: '#c9a084' }, top: { id: 'top_tee', tint: '#ff8a00' }, lower: { id: 'lower_skirt_midi', tint: '#3d5afe' },
      outer: { id: 'outer_coat', tint: '#1b8f8a' }, neck: { id: 'neck_scarf', tint: '#ffd400' }, shoes: { id: 'shoes_shoes01', tint: '#ff2d55', sock: '#ffd400' } }),
    lines: [
      ['Well. Look who found the stairs.', 'Sit, sit. Nobody up here is in a hurry, that\'s the whole point of up here.'],
      ['I grew tomatoes in a pod once. Under the rig light. They tasted of nothing, like everything down there.', 'Up here they taste of sun. Go on, have one.'],
      ['The hostel thinks this roof is a water tank. We let it think that.', 'The glass is old quiet-glass. Chips go deaf under it. That\'s not an accident.'],
      ['Most of my building is asleep in their gowns, living in frames. I don\'t blame them. It\'s easy, and it\'s warm.', 'But a body is a garden. Leave it and it goes to seed.'],
      ['You come up here like you mean it now. I can see it in your colour.', 'Bring someone one day. Someone who\'s still asleep. That\'s how all of us got here.'],
    ],
  },
  bram: {
    name: 'Bram Tull', role: 'Cooks for the roof', kind: 'liver', hue: 120, voice: 'Big, quick and loud. Talks with a ladle.',
    look: look({ kind: 'liver', body: { gender: 0.95, age: 0.25, muscle: 0.95, weight: 0.35, pecs: 0.8, vshape: 0.7, height: 0.4, firmness: 0.9 },
      face: { jaw_width: 0.5, nose_length: 0.2, brow_height: -0.2 }, posture: 0.6,
      skin: { tex: 'skin_medium', tone: '#e7c2a6' }, eyes: '#4f7a3a',
      hair: { id: 'hair_mohawk', color: '#39ff14', color2: '#141110', mode: 'roots' },
      under: { id: 'under_boxers', tint: '#ff2d55' }, top: { id: 'top_tee', tint: '#e8ff3a' }, lower: { id: 'lower_shorts', tint: '#6a3fa0' },
      outer: { id: 'outer_jacket', tint: '#ff2d55' }, shoes: { id: 'shoes_shoes01', tint: '#ffffff', sock: '#00c2ff' } }),
    lines: [
      ['New face! You eating? You\'re eating. Plate\'s on the long table.', 'Real food. Grown up here, cooked on a flame. Your frame can\'t taste it. You can.'],
      ['Taste-feeds are a picture of food sent down a wire. This is food.', 'Chew slow. Your jaw forgot how. Mine did too.'],
      ['I was a courier. Nine years linked. Fastest frame on Brightline.', 'Came up here once for a dare. Ate a pepper. Cried. Never went back to nine years.'],
      ['Feed makers pay good money to know when you\'re hungry. You know that?', 'Up here you\'re just hungry. Nobody\'s selling.'],
      ['You\'re on the rota now. Kidding. Mostly. Come Thursday, I do dumplings.'],
    ],
  },
  june: {
    name: 'June Sato', role: 'Dances, mostly', kind: 'liver', hue: 320, voice: 'Bright and teasing, sings half her sentences.',
    look: look({ kind: 'liver', body: { gender: -0.9, age: 0.2, weight: 0.45, bust: 1, hips: 0.9, butt: 0.9, waist: -0.5, muscle: 0.3, firmness: 0.8, breast_lift: 0.5 },
      face: { lips: 0.6, eye_size: 0.3, cheekbones: 0.4 }, posture: 0.6,
      skin: { tex: 'skin_light', tone: '#f3ddd0' }, eyes: '#3f6f9c',
      hair: { id: 'hair_bun', color: '#ff2bd6', color2: '#00e5ff', mode: 'tips' },
      under: { id: 'under_bra_briefs', tint: '#ff4fd8' }, top: { id: 'top_tee', tint: '#00e5c0' }, lower: { id: 'lower_skirt_mini', tint: '#ffd400' },
      neck: { id: 'neck_scarf', tint: '#b000ff' }, glasses: { id: 'face_shades', tint: '#ff3355' }, shoes: { id: 'shoes_shoes01', tint: '#ff4fd8', sock: '#ffffff' } }),
    lines: [
      ['Oh hi! Feet still work? Prove it.', 'Floor\'s by the speaker. No frame, no balance assist. Wobbling is the fun part.'],
      ['I had a chip once. Quietlight. My linger score was ninety-eight, they sent me a cake. A picture of a cake.', 'Rue used to come up here, did you know? Before she quit them.'],
      ['They study us, you know. Not the frames. The bodies in the pods. How long you can leave one before it stops minding.', 'We\'re the bad data. People who come back.'],
      ['My mum is a Lock-in. Three floors down. I visit and talk to her frame on the street because that\'s where she lives now.', 'One day I\'ll get her up here. One song. That\'s all it takes.'],
      ['You dance like a frame. Stiff. Gorgeous. Again!'],
    ],
  },
  kesh: {
    name: 'Kesh Adeyemi', role: 'Waking up', kind: 'liver', hue: 200, voice: 'Quiet, careful, finishes every sentence like it might be his last.',
    look: look({ kind: 'liver', body: { gender: 0.9, age: 0.1, weight: -0.45, muscle: -0.2, height: 0.5, firmness: 0.1 },
      face: { cheek_hollow: -0.3, eye_bags: 0.3, cheeks: -0.2 }, posture: -0.15,
      skin: { tex: 'skin_dark', tone: '#ffffff', pallor: 0.2 }, eyes: '#3d2a1a',
      hair: { id: 'hair_short04', color: '#141110', color2: '#141110', mode: 'solid' },
      under: { id: 'under_singlet_boxers', tint: '#8a8c90' }, top: { id: 'top_tee', tint: '#30343c' }, lower: { id: 'lower_shorts', tint: '#1b8f8a' },
      outer: { id: 'outer_coat', tint: '#e8b400' }, head: { id: 'head_beanie', tint: '#ff5a36' }, neck: { id: 'neck_scarf', tint: '#3d5afe' }, shoes: { id: 'shoes_shoes01', tint: '#30343c', sock: '#ffd400' } }),
    lines: [
      ['Sorry. Still slow on stairs. Two weeks out of the pod.', 'Mari says it comes back. The legs remember before you do.'],
      ['I was linked four years. My frame had a better life than me. Better clothes, too.', 'The coat\'s Mari\'s. Everybody\'s first coat is Mari\'s.'],
      ['Some nights I want to go back down and plug in. It\'s so quiet down there.', 'Then Bram shouts about dumplings and I forget.'],
      ['I walked round the whole roof this morning. Twice. Nobody clapped. I clapped.'],
      ['You look better than when you first came up. Don\'t argue, I\'m an expert in looking worse.'],
    ],
  },
  dagny: {
    name: 'Dagny Holm', role: 'Remembers', kind: 'liver', hue: 260, voice: 'Gravel and honey. Old songs. Takes her time and yours.',
    look: look({ kind: 'liver', body: { gender: -0.8, age: 1, weight: 0.65, belly: 0.5, bust: 0.6, hips: 0.5, muscle: 0.1, firmness: 0.1, height: -0.35 },
      face: { cheeks: 0.3, jaw_width: 0.2, nose_length: 0.3 }, posture: 0.1,
      skin: { tex: 'skin_light', tone: '#e7c2a6' }, eyes: '#7aa6c8',
      hair: { id: 'hair_dreads', color: '#e9e4dc', color2: '#b388ff', mode: 'tips' },
      under: { id: 'under_bra_briefs', tint: '#8f6a52' }, top: { id: 'top_tee', tint: '#d8452b' }, lower: { id: 'lower_skirt_midi', tint: '#7c4dff' },
      outer: { id: 'outer_jacket', tint: '#3f7a4a' }, neck: { id: 'neck_scarf', tint: '#ff8a00' }, glasses: { id: 'face_shades', tint: '#c9a26b' }, shoes: { id: 'shoes_shoes01', tint: '#c9a26b', sock: '#ff2d55' } }),
    lines: [
      ['Pull up a crate, love. My knees and I have opinions about standing.'],
      ['When I was your age there were more people on the street than frames. Can you picture it? Elbows everywhere.', 'Nobody had a linger score. You just lingered.'],
      ['We\'re not a secret because we\'re bad. We\'re a secret because we\'re bad for business.', 'A person on a roof spends nothing for hours. That frightens a lot of signs.'],
      ['I sing the old ones on Fridays. Off-key on purpose, so nobody records them.'],
      ['Keep your body, love. Whatever else they sell you. It\'s the only one they don\'t make.'],
    ],
  },
  pell: {
    name: 'Pell Varga', role: 'Pod 2209 · next door', kind: 'lockin', hue: 210, voice: 'A dry whisper, slow to start, voice not used in months.',
    look: look({ kind: 'lockin', body: { gender: 0.7, age: 0.45, weight: -0.95, muscle: -0.95, firmness: -0.8, butt: -0.7, pecs: -0.6, vshape: -0.5, height: 0.2 },
      face: { cheeks: -0.8, cheek_hollow: -0.9, eye_bags: 0.9 }, posture: -0.9,
      skin: { tex: 'skin_light', tone: '#e6e0dc', pallor: 0.85, shadows: 0.8 }, eyes: '#7c7f86',
      hair: { id: 'hair_short02', color: '#8d8d8d', color2: '#8d8d8d', mode: 'solid' },
      under: { id: 'under_boxers', tint: '#bdbdbd' }, outfit: { id: 'gown_ward', tint: '#cfe3f2', sheer: 0.3 }, shoes: { id: '' } }),
    lines: [
      ['...Mm? Is it rent day?', '...Close the door. The light gets into the frame. I\'m in the middle of something.'],
      ['...You again. You\'re walking. Huh.', '...The loud ones go up to the roof at night. Through the maintenance door. Don\'t tell the hostel.'],
      ['...I had legs like that. I think. I\'ll check later.', '...Later.'],
    ],
  },
  ottilie: {
    name: 'Ottilie Marsh', role: 'Pod 2211', kind: 'lockin', hue: 190, voice: 'Never heard. A hum through the door, and a feed jingle on loop.',
    look: look({ kind: 'lockin', body: { gender: -0.8, age: 0.3, weight: -0.8, muscle: -0.8, firmness: -0.6, breast_lift: -0.5 },
      face: { cheek_hollow: -0.7, eye_bags: 0.7 }, posture: -0.7,
      skin: { tex: 'skin_medium', tone: '#ecdcd6', pallor: 0.7, shadows: 0.6 }, eyes: '#6b4a2b',
      hair: { id: 'hair_long01', color: '#5a3b24', color2: '#5a3b24', mode: 'solid' },
      under: { id: 'under_bra_briefs', tint: '#e9e4dc' }, outfit: { id: 'gown_shift', tint: '#d9d6ea', sheer: 0.3 }, shoes: { id: '' } }),
    lines: [
      ['...Oh. A face. A real one.', '...I\'m at the seaside. Well. My frame is. It\'s lovely there.'],
      ['...You\'re not June, are you? June waves at my frame on the street. I wave back. I think.', '...Tell her the seaside is lovely.'],
    ],
  },
  // H4 corridor neighbours: looks from the H1 lock-in generator (randomState, 'lockin') with the seed, then the overrides
  tobin: {
    name: 'Tobin Rusk', role: 'Pod 2213 · behind the frosted glass', kind: 'lockin', hue: 200, voice: 'Clipped, distracted, mid-match.',
    gen: { seed: 2213, female: false, over: { outfit: { id: '' }, under: { id: 'under_singlet_boxers', tint: '#bdbdbd' }, hair: { id: 'hair_short04', color: '#2e2119' } } },
    lines: [
      ['(through the glass, without opening his eyes) ...Not now. Match point.'],
      ['...Is someone out there? The door says nobody\'s out there.'],
    ],
  },
  edda: {
    name: 'Edda Lom', role: 'Pod 2215', kind: 'lockin', hue: 190, voice: 'Polite, faraway, in a hurry to be back.',
    gen: { seed: 2215, female: true, over: { outfit: { id: 'gown_ward', tint: '#e9eef2', sheer: 0.25 }, shoes: { id: '' } } },
    lines: [['...Washroom. Back in a minute. Don\'t let it unlink me.']],
  },
  // H4 Rest Clinic (Quietlight, 1F)
  sena: {
    name: 'Sena Voss', role: 'Body tech · Quietlight', kind: 'staff', hue: 188, voice: 'Precise and soft, like a nurse reading a meter.',
    look: look({ kind: 'staff', body: { gender: -0.7, age: 0.4, weight: -0.1, muscle: 0.1, firmness: 0.3, height: 0.2 },
      face: { cheekbones: 0.3, jaw_width: -0.2 }, posture: 0.3,
      skin: { tex: 'skin_medium', tone: '#e7c2a6' }, eyes: '#3f6f9c',
      hair: { id: 'hair_bun', color: '#141110', color2: '#141110', mode: 'solid' },
      under: { id: 'under_bra_briefs', tint: '#e9e4dc' }, top: { id: 'top_tee', tint: '#dfe9ee' }, lower: { id: 'lower_skirt_midi', tint: '#8a97a0' },
      outer: { id: 'outer_coat', tint: '#f4f7f8' }, shoes: { id: 'shoes_shoes02', tint: '#e9eef2', sock: '#f6f6f2' } }),
    lines: [
      ['Rest Clinic. Free body check, courtesy of Quietlight Human Factors.', 'Stand in the ring, look straight ahead, try not to have a thought. Thoughts skew the numbers.'],
      ['Most of my patients come in still linked. Their frames are at work. I measure what\'s left.', 'We call it maintenance. Like a building.'],
      ['The numbers they like best are the flat ones. Flat means nobody\'s minding.', '...That came out wrong. Or right. I\'m not sure any more.'],
      ['You keep walking in on your own legs. Your file is getting very interesting to them.', 'I\'d make it boring, if I were you. Boring files get left alone.'],
      ['I go up to a roof sometimes, after shift. Don\'t ask which.', 'Measuring people all day, you start wanting to be one.'],
    ],
  },
  hollis: {
    name: 'Hollis Pryor', role: 'Waiting · pod 1804', kind: 'lockin', hue: 200, voice: 'Slow and courteous, half here.',
    gen: { seed: 1804, female: false, over: { outfit: { id: 'gown_ward', tint: '#cfe3f2', sheer: 0.2 }, hair: { id: 'hair_short01', color: '#8d8d8d' }, body: { age: 0.8 } } },
    lines: [
      ['...Is it my turn? My frame\'s in a meeting. I can wait. I\'m very good at waiting.'],
      ['...They give you a biscuit after. A real one. I come for the biscuit.'],
    ],
  },
  wren: {
    name: 'Wren Adair', role: 'On the bed · being measured', kind: 'lockin', hue: 200, voice: 'Thin, polite, cold.',
    gen: { seed: 1911, female: true, over: { outfit: { id: '' }, under: { id: 'under_singlet_briefs', tint: '#e9e4dc' } } },
    lines: [
      ['...Cold. It\'s always cold in here. Is that on purpose?'],
      ['...My frame wins prizes. For dancing. Did you know? I\'ve never seen them.'],
    ],
  },
  // H4 the Boiler Room (basement gym, Livers)
  ivo: {
    name: 'Ivo Brandt', role: 'Runs the Boiler Room', kind: 'liver', hue: 24, voice: 'Deep, dry, slow to smile and then won\'t stop.',
    look: look({ kind: 'liver', body: { gender: 0.95, age: 0.85, weight: 0.6, muscle: 0.85, pecs: 0.6, belly: 0.4, height: 0.3, firmness: 0.5 },
      face: { jaw_width: 0.6, brow_height: -0.3, nose_width: 0.4 }, posture: 0.4,
      skin: { tex: 'skin_dark', tone: '#ffffff' }, eyes: '#3d2a1a',
      hair: { id: 'hair_short01', color: '#e9e4dc', color2: '#e9e4dc', mode: 'solid' },
      under: { id: 'under_singlet_boxers', tint: '#ffffff' }, top: { id: 'top_tee', tint: '#ff5a36' }, lower: { id: 'lower_shorts', tint: '#1b2a6a' },
      neck: { id: 'neck_scarf', tint: '#ffd400' }, shoes: { id: 'shoes_shoes03', tint: '#ffffff', sock: '#ff2d55' } }),
    lines: [
      ['Bram sent you? Good. Bram never sends anyone. He just shouts about them until they come.', 'Boiler Room. Warmest room in the building, and nobody wants to rent it. Perfect.'],
      ['Frames don\'t get tired, so they never get stronger. Think about that.', 'You get tired. Then you get stronger. That\'s the whole trick. Nobody can sell it to you.'],
      ['I was a loader-frame jockey. Twenty years lifting crates with somebody else\'s arms.', 'First crate I lifted with my own, I cried. Bram cries too. It\'s a thing up here. Down here. Wherever.'],
      ['The hostel thinks this is a boiler room. It is a boiler room. We just happen to be in it.'],
      ['You\'re steady on your feet now. Bring someone down one day. Somebody still in a gown. Slowly.'],
    ],
  },
  rosa: {
    name: 'Rosa Quill', role: 'Runs nowhere, fast', kind: 'liver', hue: 160, voice: 'Breathless, cheerful, never finishes a stride.',
    look: look({ kind: 'liver', body: { gender: -0.85, age: 0.3, weight: -0.1, muscle: 0.7, firmness: 0.9, height: 0.3, waist: -0.3, butt: 0.5 },
      face: { cheekbones: 0.5, eye_size: 0.2 }, posture: 0.7,
      skin: { tex: 'skin_light', tone: '#f3ddd0' }, eyes: '#4f7a3a',
      hair: { id: 'hair_ponytail01', color: '#00ffa8', color2: '#2b6bff', mode: 'tips' },
      under: { id: 'under_bikini', tint: '#2b6bff' }, top: { id: 'top_tee', tint: '#ff4fd8' }, lower: { id: 'lower_shorts', tint: '#00c2ff' },
      glasses: { id: 'face_shades', tint: '#ffd400' }, shoes: { id: 'shoes_shoes05', tint: '#e8ff3a', sock: '#ff2d55' } }),
    lines: [
      ['Hi! Can\'t stop. Well, I can. I just don\'t want to.'],
      ['This belt goes nowhere. I love it. Nobody can sell you an ad on a treadmill to nowhere.'],
      ['My frame ran marathons for sponsors. I\'d wake up with the medal on a screen.', 'This blister\'s mine, though. Look. Actually, don\'t look.'],
    ],
  },
  tam: {
    name: 'Tam Osei', role: 'Lifts, laughs', kind: 'liver', hue: 280, voice: 'Big laugh first, words second.',
    look: look({ kind: 'liver', body: { gender: 0.6, age: 0.35, weight: 0.95, belly: 0.9, muscle: 0.5, double_chin: 0.5, height: 0.1, firmness: 0.4 },
      face: { cheeks: 0.7, lips: 0.3 }, posture: 0.5,
      skin: { tex: 'skin_dark', tone: '#ffffff' }, eyes: '#3d2a1a',
      hair: { id: 'hair_dreads', color: '#b000ff', color2: '#ffd400', mode: 'tips' },
      under: { id: 'under_boxers', tint: '#ffd400' }, top: { id: 'top_tee', tint: '#7c4dff' }, lower: { id: 'lower_shorts', tint: '#ff8a00' },
      head: { id: 'head_beanie', tint: '#28e07a' }, shoes: { id: 'shoes_shoes01', tint: '#ff2d55', sock: '#ffffff' } }),
    lines: [
      ['Ha! New legs. Welcome to the sweatiest secret in the building.'],
      ['I\'m not down here to get thin. I\'m down here to get here. You know?'],
      ['Took me three goes to get down those stairs the first time. Now I race Rosa up them. I lose. Loudly.'],
    ],
  },
};

// The Glasshouse: who sits where, what they do, and when they are up there (minute of the day)
export const GARDEN_CAST = [
  { id: 'mari', spot: 'beds', clip: 'idle', always: true },
  { id: 'bram', spot: 'grill', clip: 'talk2', always: true },
  { id: 'june', spot: 'floor', clip: 'dance2' },
  { id: 'kesh', spot: 'bench', clip: 'sit_idle' },
  { id: 'dagny', spot: 'table', clip: 'sit_idle' },
];
export const CLINIC_CAST = [
  { id: 'sena', spot: 'desk', clip: 'idle' },
  { id: 'hollis', spot: 'wait', clip: 'sit_idle' },
  { id: 'wren', spot: 'bed', clip: 'lie_idle', lie: true },
];
export const GYM_CAST = [
  { id: 'ivo', spot: 'ivo', clip: 'talk3' },
  { id: 'rosa', spot: 'rosa', clip: 'run' },
  { id: 'tam', spot: 'tam', clip: 'hands_up', bar: true },
];
// the corridor neighbours in their pods; 'awake' = eyes open, staring; 'twitch' = the odd jerk in the rig
export const HALL_CAST = [
  { id: 'pell', pod: 2209 },
  { id: 'ottilie', pod: 2211, awake: true },
  { id: 'tobin', pod: 2213, twitch: true },
];

// H4 through-line: the "Pell stands up" arc (js/sim/humans.js arcNext) and the Livers pointing at the new places
export const ARC_LINES = {
  1: { who: 'pell', lines: ['...You go up there. The roof. I can smell it on you. Grass.', '...What\'s it like? Walking. I know what it\'s like. I mean what\'s it like now.'] },
  2: { who: 'mari', lines: ['Pell? In 2209? Oh, love. I\'ve walked past that door a thousand times.', 'Here. My spare coat. Everybody\'s first coat is mine. Don\'t make a speech when you give it to him. Just leave it on the bed.'] },
  3: { who: 'sena', lines: ['2209. Varga. I know his file by heart. "Stable", we call it.', 'Off the record: his legs can still take him. A minute standing would do more than any drip. Don\'t write that down anywhere.'] },
  4: { who: 'pell', lines: ['...Is that a coat?', '...Help me with the arm. No. The other arm.'], after: ['...It\'s long. The corridor. I thought it was shorter.', '...That\'s enough. That\'s enough for today.', '...Thank you.'] },
};
export const PELL_AFTER = [
  ['...I stood up. Tuesday, I think. Was it Tuesday?', '...The coat smells of tomatoes.'],
  ['...Tell the one with the coat... Mari. Tell her it fits.'],
];
export const HINTS = {
  june: { when: 'clinic', lines: ['They measure the Lock-ins downstairs, you know. The Rest Clinic, by the lift.', 'Go and see what they see. In your own body, not your frame.'] },
  bram: { when: 'gym', lines: ['Hey. You\'ve got legs on you now. Boiler Room, down the back stairs by my grill.', 'Ivo runs it. Evenings, and stupid-early mornings. Tell him I sent you. He\'ll know I didn\'t.'] },
  kesh: { when: 'gym', lines: ['Ivo got me on the treadmill downstairs. Four minutes. I nearly died.', 'I\'m going back Thursday. Come and watch me nearly die again. Back stairs, by the grill.'] },
};

export const EVENING = [17 * 60, 3 * 60];
export const eveningAt = (m) => m >= EVENING[0] || m < EVENING[1];

export const NOTE_TEXT = ['A folded note, pushed under your door', '"You have a body. Come and use it.', 'Roof, any evening. Maintenance door at the end of the corridor.', 'Come as you are. Not in your frame. · the Glasshouse"'];

export const tierLine = (id, tie) => { const L = HUMANS[id]?.lines || []; return L.length ? L[Math.min(L.length - 1, Math.max(0, tie))] : null; };
