// Three small jobs per dimension, each asked by a survivor (it shows once they are in the Sanctum).
//   kill   n of one anomaly kind in that dimension (counted over every run)
//   elite  n elites there        secret  n of its secrets found       clean  clear it without a Soul Anchor
//   rush   reach domain stage `stage` within `secs` of the run starting
// Rewards are small: coins, materials, a potion or an Anchor.
const Q = (dim, i, giver, type, o, text, reward) => ({ id: `q${dim}${'abc'[i]}`, dim, giver, type, ...o, text, reward });
export const QUESTS = [
  Q(1, 0, 'okafor', 'kill', { kind: 'swift', n: 25 }, 'The Swift ones keep nicking my stock. Twenty-five of them, please.', { coins: 90 }),
  Q(1, 1, 'okafor', 'secret', { n: 1 }, 'Something on the Row is not quite right. Find it.', { coins: 60, potions: 1 }),
  Q(1, 2, 'pip', 'rush', { stage: 3, secs: 240 }, 'Expand three times inside four minutes. I’ll count.', { coins: 80, ash: 4 }),
  Q(2, 0, 'dev', 'kill', { kind: 'eel', n: 20 }, 'Eels in the engine. Twenty, and I’ll call it even.', { coins: 150, ember: 2 }),
  Q(2, 1, 'hollis', 'elite', { n: 3 }, 'Three of the big glowing ones. Report back.', { coins: 170 }),
  Q(2, 2, 'dev', 'clean', {}, 'Clear the Quarter without an Anchor. Show-off.', { anchors: 1 }),
  Q(3, 0, 'wren', 'kill', { kind: 'jukebox', n: 15 }, 'Fifteen jukeboxes. They hum the end of things.', { coins: 220, glass: 1 }),
  Q(3, 1, 'wren', 'secret', { n: 1 }, 'One of the Mortuary’s oddities. You’ll know it.', { coins: 200, potions: 1 }),
  Q(3, 2, 'hollis', 'rush', { stage: 4, secs: 330 }, 'Four expansions in five and a half minutes. Drill.', { coins: 240 }),
  Q(4, 0, 'thistle', 'kill', { kind: 'stag', n: 15 }, 'Fifteen stags. For the record.', { coins: 280, ember: 3 }),
  Q(4, 1, 'thistle', 'secret', { n: 2 }, 'Two of the garden’s secrets, filed.', { coins: 300, glass: 1 }),
  Q(4, 2, 'pip', 'clean', {}, 'Do the garden with no Anchor. Bet you can’t.', { anchors: 1 }),
  Q(5, 0, 'pennyworth', 'kill', { kind: 'commuter', n: 20 }, 'Twenty commuters, without tickets.', { coins: 340 }),
  Q(5, 1, 'pennyworth', 'rush', { stage: 3, secs: 270 }, 'Three expansions in four and a half minutes. On time, for once.', { coins: 320, ash: 8 }),
  Q(5, 2, 'hollis', 'elite', { n: 4 }, 'Four elites on the platforms.', { coins: 360, potions: 1 }),
  Q(6, 0, 'rosa', 'kill', { kind: 'ladle', n: 15 }, 'Fifteen ladles. Pour them out.', { coins: 400, ember: 4 }),
  Q(6, 1, 'rosa', 'clean', {}, 'Clear the works without an Anchor. Health and safety.', { anchors: 1 }),
  Q(6, 2, 'dev', 'secret', { n: 1 }, 'There’s good metal hidden in the Slagworks. Find me one thing.', { coins: 380, glass: 2 }),
  Q(7, 0, 'agnes', 'kill', { kind: 'chair', n: 15 }, 'Fifteen wheelchairs. They don’t need pushing.', { coins: 460 }),
  Q(7, 1, 'agnes', 'secret', { n: 1 }, 'Something in Saint Vesper’s is too clean. Bring it out.', { coins: 440, potions: 1 }),
  Q(7, 2, 'wren', 'elite', { n: 4 }, 'Four elites in the nave.', { coins: 480, glass: 1 }),
  Q(8, 0, 'coco', 'kill', { kind: 'balloon', n: 20 }, 'Pop twenty balloons. They’re not balloons.', { coins: 520 }),
  Q(8, 1, 'coco', 'rush', { stage: 4, secs: 330 }, 'Four expansions in five and a half minutes. Ta-da!', { coins: 500, ash: 10 }),
  Q(8, 2, 'pip', 'secret', { n: 1 }, 'Win me a prize. A secret one.', { coins: 480, potions: 1 }),
  Q(9, 0, 'vance', 'kill', { kind: 'clerk', n: 20 }, 'Twenty clerks. Terminate their contracts.', { coins: 580, glass: 2 }),
  Q(9, 1, 'vance', 'clean', {}, 'Clear the Heights without an Anchor. No overdraft.', { anchors: 1 }),
  Q(9, 2, 'thistle', 'secret', { n: 2 }, 'Two secrets of the Heights, for the archive.', { coins: 600 }),
  Q(10, 0, 'page', 'kill', { kind: 'gilt', n: 20 }, 'Twenty of the gilt ones. They used to bow to me.', { coins: 700, ember: 6 }),
  Q(10, 1, 'page', 'elite', { n: 5 }, 'Five elites in the throne room.', { coins: 700, glass: 2 }),
  Q(10, 2, 'hollis', 'clean', {}, 'The Throne, no Anchor. Then we’ll talk.', { anchors: 1 }),
];
export const QUEST = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
export const questsOf = (dim) => QUESTS.filter((q) => q.dim === dim);
