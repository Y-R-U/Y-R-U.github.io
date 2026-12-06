// S11 telemetry-chip side story (docs/SANDBOX.md §2). Sandbox only; nothing here touches the Story.
export const FIRM = 'Quietlight Human Factors';
export const CHIP_OFFER = { day: 3, level: 3 };
export const CHIP_RATE = 0.07;           // cr per logged (linked) game minute at level 1, ×1.09 per level: a full week ≈ one day of hand income
export const CHIP_WEEK_CAP = 7 * 16 * 60; // logged minutes that count toward one week's stipend
export const CHIP_REPORT_DAYS = 2;       // the first odd morning report, mornings after fitting
export const CHIP_ENDINGS = {
  keep: { id: 'keep', name: 'Panel Gold', mult: 1.5, desc: 'You kept the chip. Quietlight pays you half as much again.' },
  remove: { id: 'remove', name: 'Unwatched', mult: 0, feed: 0.25, desc: 'The chip is out. Taste-feeds last a quarter longer now nobody times them against you.' },
  turn: { id: 'turn', name: 'Looped', mult: 0.5, desc: 'The chip sends a dull loop. Quietlight pays half, and Rue posts a data drop on the board every week.' },
};
export const RUE_PAY = 1.6;
export const BOOTH = { id: 'quietlight', district: 'brightline', label: 'Quietlight · telemetry booth' };
export const RUE_HOURS = [22 * 60, 4 * 60];
export const rueOpenAt = (m) => m >= RUE_HOURS[0] || m < RUE_HOURS[1];

// beat n = what the player knows; the lead is where beat n points next
export const LEADS = [
  null,
  { who: 'Tess', at: 'The Socket · Aurum Plaza', hours: '16:00–04:00', district: 'aurum_plaza', target: 'socket', npc: 'reg_tess',
    text: 'What is a "linger score"? Tess at the Socket used to wear a chip.' },
  { who: 'Vee', at: 'Lacquer · Brightline', hours: '10:00–22:00', district: 'brightline', target: 'salon', npc: 'stylist_vee',
    text: 'Tess says the salon\'s chipped clients all book on the same nights. Ask Vee at Lacquer.' },
  { who: 'Dov', at: 'Nexus Frames · Aurum Plaza', hours: '08:00–20:00', district: 'aurum_plaza', target: 'showroom', npc: 'bazaar',
    text: 'Vee thinks the shops buy the chip data. Dov at the Nexus Frames parts counter reads the sales sheets.' },
  { who: 'Data drop', at: 'Contract board', hours: 'any time', district: 'brightline', target: 'contracts', board: true,
    text: 'A courier carries Quietlight\'s sealed data drop every week. Take the job from the contract board and read the label.' },
  { who: 'R.', at: 'Aurum Plaza · by the boulevard', hours: '22:00–04:00', district: 'aurum_plaza', target: 'rue', npc: 'rue',
    text: 'A note under the seal: "If you\'re reading this, meet me. Aurum, by the boulevard, after ten. R."' },
];

// journal notes, one per beat reached
export const NOTES = [
  'Quietlight fitted the chip. It pays for the hours you spend linked.',
  'Morning report: "Linger score 94. You stayed linked longer than most riders your age. Thank you for staying!"',
  'Tess: every time she went to Unlink, a half-price feed popped up. Right then. Every time.',
  'Vee: chipped clients book resprays on the same lonely evenings, an hour after an offer lands.',
  'Dov: the showroom\'s sales sheet has a column called "linger windows", bought from a partner.',
  'The label: QUIETLIGHT → THE LINGER INDEX · 212 subscribers · "riders who stay linked, and what keeps them there".',
  'Rue built the Linger Index. Nobody is watching the city. They are watching how long you stay away from your body.',
];

export const SPEAKERS = {
  quietlight: { speaker: 'Noor Abara', role: 'Quietlight Human Factors · booth', portrait: { kind: 'human', seed: 52, hue: 210 } },
  reg_tess: { speaker: 'Tess', role: 'Regular · the Socket', portrait: { kind: 'robot', seed: 24, model: 'civ_black' } },
  stylist_vee: { speaker: 'Vee', role: 'Stylist · Lacquer', portrait: { kind: 'robot', seed: 31, model: 'civ_gold' } },
  bazaar: { speaker: 'Dov', role: 'Parts counter · Nexus Frames', portrait: { kind: 'robot', seed: 41, model: 'civ_chrome' } },
  rue: { speaker: 'Rue Calder', role: 'Used to work for Quietlight', portrait: { kind: 'human', seed: 63, hue: 280 } },
};

export const TALK = {
  2: ['Linger score? Oh, rider. I had one of those chips.',
    'Every time I reached for Unlink, a little coupon popped up. Citrus Spark, half price. Right then. Every single time.',
    'I thought I was lucky. Then I thought I was predictable. Vee at Lacquer says her chipped clients are the same. Ask her.'],
  3: ['Chipped clients? Funny you ask.',
    'They all book on the same evenings. The quiet ones, when you\'d normally go home and sleep. An offer lands, an hour later there they are on my turntable.',
    'Somebody tells the shops when you\'re about to log off. Dov at the Nexus parts counter reads the sales sheets. He\'d know who sells that.'],
  4: ['Keep your voice down. Our sales sheet has a column called "linger windows". It comes from a partner. I\'m not meant to know who.',
    'What I do know: a courier collects a sealed data drop from Quietlight every week. Brightline board. Pays fine.',
    'If you happened to be the courier, you might happen to read the label.'],
  6: ['You read the label. Good. I\'m Rue. I built the Linger Index, back when I thought it was harmless.',
    'Nobody\'s spying on the city. The chip watches one thing: how long you stay out of your body, and what keeps you out a bit longer.',
    'The Index sells that to anyone who earns while you\'re linked. Bars, feed makers, sign people, frame shops. Nobody\'s a villain. That\'s the strange part.',
    'So. It\'s your chip. What do you want to do with it?'],
};
export const CHOICES = [
  { id: 'keep', text: 'Keep it. Money is money.', tag: 'Stipend ×1.5' },
  { id: 'remove', text: 'Take it out.', tag: 'Feeds last longer' },
  { id: 'turn', text: 'Feed them a dull loop.', tag: '½ stipend + Rue\'s drops' },
];
export const AFTER = {
  keep: 'Then get paid properly. I\'ve bumped you to Panel Gold. And go home when you\'re tired, rider. Nobody pays you for that.',
  remove: 'Booth on Brightline will take it out, no questions. You\'ll notice the feeds last longer. They were never timed for you anyway.',
  turn: 'Ha. I like you. Your chip will report the dullest week in Halcyon, forever. I\'ll put a drop on the board for you now and then. Riders should know what they\'re worth.',
};
export const PAY_NOTES = [
  'Thank you for linking with Quietlight!',
  'You linger longest on rainy evenings. So do we.',
  'Your Unlink taps were slower this week. Lovely.',
  'We noticed a new favourite feed. Great choice.',
  'You stayed. Thank you for staying.',
];
export const PAY_NOTE_END = {
  keep: 'Panel Gold · thank you for staying.',
  turn: 'A very ordinary week. Thank you.',
};
