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
    lines: [],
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
export const EVENING = [17 * 60, 3 * 60];
export const eveningAt = (m) => m >= EVENING[0] || m < EVENING[1];

export const NOTE_TEXT = ['A folded note, pushed under your door', '"You have a body. Come and use it.', 'Roof, any evening. Maintenance door at the end of the corridor.', 'Come as you are. Not in your frame. · the Glasshouse"'];

export const tierLine = (id, tie) => { const L = HUMANS[id]?.lines || []; return L.length ? L[Math.min(L.length - 1, Math.max(0, tie))] : null; };
