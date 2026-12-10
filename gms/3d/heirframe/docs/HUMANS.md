# HEIRFRAME — the human side (Sandbox bible)

Status: v1, 2026-12-11 (H3). Sandbox only; nothing here touches Story. Consistent with docs/SANDBOX.md §2, §4, §7.
No Story material: no Vael, no heir-key, no ark. Live presets and lines: `js/data/humans.js`; pure rules: `js/sim/humans.js`.

## 1. Halcyon's people
Almost everyone in Halcyon lives through a frame. You link in the morning (or never unlink at all), and your frame
walks the boulevards, works, shops, races and drinks charge at the Socket. Your body stays home in its rig, in a pod or
a room, fed and turned by the bed. Nobody calls this sad. It is just how the city works: frames are faster, prettier,
never tired, and the street is built for them.

Two kinds of real humans come out of that.

### Lock-ins (most people)
- They barely leave their pods. The rig feeds them, the frame lives for them.
- **Look:** plain, thin to gaunt, pale, eye shadows, slumped. Gowns (sometimes sheer over underwear) or just underwear.
  Barefoot. Hair cut short because it is easy, or grown long because nobody looks.
- **Life:** awake only on the Link. Their rooms are dim, tidy and silent apart from the rig's hum and the odd
  feed jingle through a door. If you wake one, they are confused, polite, and want to get back.
- **They are not villains or victims in the story's eyes.** They are people barely living, comfortably.
- In-game: body drift (H2) is the road to becoming one. Long Link time slowly pulls *your* body toward this look.

### Livers (a few, mostly secret)
- Small groups who still meet in their own bodies: on roofs, in old bathhouses, in back rooms.
- **Look:** healthy. Some muscular, some voluptuous, some fat, all *there*. Wild hair and wild colours (neon tips,
  mohawks, silver afros, dreads). Too many clothes: coat over jacket over tee, scarves, hats, shades, odd socks.
- **Life:** cooking on a real flame, growing food, dancing badly, singing old songs, walking for no reason.
- **Why they hide:**
  1. Landlords. The Lullaby Rest's whole pitch is *sleep well, link well*. Bodies wandering the corridors are a
     liability and a complaint.
  2. Embarrassment. Being seen in your own body on the street is like being seen in your pyjamas.
  3. Business. A person on a roof spends nothing for hours. Signs, feed makers and bars earn while you are linked.
     Livers are, as Dagny puts it, "bad for business".
- **Core contrast (the point of the whole thread):** a body wasting away in a gown, against a body that eats, dances,
  sweats and laughs. Same city, same night, three floors apart.

## 2. Who is watching (ties to the S11 telemetry chip)
- Quietlight Human Factors pays riders to wear a telemetry chip. S11 reveals the *Linger Index*: how long you stay out of
  your body, and what keeps you out a bit longer, sold to anyone who earns while you are linked.
- **H3 adds the other half:** Quietlight's "human factors" panel is really a study of Lock-in **bodies**. How long a body
  can be left before it stops minding. Lock-ins are the good data. Livers are the bad data: people who come back.
- **The Livers know.** The Glasshouse is built from old *quiet-glass*: chips go deaf under it. Mari chose it on purpose.
  June wore a chip once (linger score 98, they sent her a picture of a cake). Rue Calder, who built the Index, used to
  come up to the roof before she quit Quietlight.
- Taking the chip, keeping it or removing it never locks you out of the human side. Finishing the chip thread is one
  way the Glasshouse note reaches you sooner (§4).

## 3. The places
- **Your room** (every tier): your body lies in its rig; your frame docks on its cradle. **Get up** unlinks you fully
  and you stand in your own body. **Lie down** relinks.
- **The Lullaby Rest corridor** (*hall*): a long, low hallway of numbered pod doors. Dim strip lights, a humming
  rig behind every door. Pod 2209's door sticks half open (Pell). At the far end, a maintenance door: **Roof**.
- **The Glasshouse** (*garden*, the first hidden human place): a rooftop greenhouse above the Lullaby Rest. Quiet-glass
  walls on the city lights, raised beds, a long table with real food, Bram's grill, a dance floor by a crackly speaker,
  string lights. Livers are up there every evening (17:00–03:00); by day only Mari and Bram.
- **Later (H4):** clinic, gym, bathhouse; more neighbours in their pods.

## 4. Finding the Glasshouse (hidden, findable, ignorable)
1. From **game day 4** (or the morning after the telemetry thread closes, if that is sooner), a folded **note** lies
   under your door when you get home. Reading it: *"You have a body. Come and use it. Roof, any evening. Maintenance door
   at the end of the corridor. Come as you are. Not in your frame. · the Glasshouse"*
2. **Get up** in your room and walk out of the door on foot. Frames can't go there: the corridor is for bodies.
3. Wake **Pell** in pod 2209 on the way and, from his second talk, he whispers that "the loud ones" go up to the roof.
4. The **Roof** door opens once you have read the note (before that it is "Maintenance · staff only").
- Ignoring all of it costs nothing. No toasts nag you; the note just sits by the door.

## 5. What you do there (undoing drift; js/sim/humans.js)
Each one is a short animated beat (no modal), costs game time, and gently lowers body drift. Repeating the same one on the
same game day helps half as much, then a quarter. Scale: one fully linked game day adds 0.04 drift; a night's sleep takes 0.04 off.

| Activity | Where | Game time | Drift cut |
|---|---|---|---|
| A real meal (sit at the long table with Bram's food) | Glasshouse | 45 min | 0.05 |
| Dance with June | Glasshouse | 30 min | 0.04 |
| Work the beds with Mari | Glasshouse | 40 min | 0.03 |
| A long stretch | your room or the Glasshouse | 15 min | 0.015 |

Any time out of the Link also counts as rest (H2), so the trip up there helps a little on its own.

## 6. The humans
Talking uses the normal dialogue card with a human portrait. Each new game day you talk to someone, your **tie** with them
rises by one (max 5) and they say the next tier of their lines. Presets are character JSON for `js/actors/human.js`
(normaliseState fills every slot not given). All assets are the H1 CC0 set (tools/humans/CREDITS.md).

### Mari Okafor · keeps the Glasshouse (Liver)
- **Backstory:** sixties, grew tomatoes under a rig light in a pod for years until they "tasted of nothing, like
  everything down there". Found the quiet-glass greenhouse on the Lullaby Rest roof, told the hostel it was a water tank,
  and started inviting neighbours up one at a time. Everybody's first coat is Mari's.
- **Look:** heavy, strong, short; dark skin; silver afro; orange tee, blue midi skirt, teal wool coat, yellow scarf, red shoes.
- **Voice:** low and warm, unhurried, laughs before the punchline.
- **Lines:** "Well. Look who found the stairs." · "The glass is old quiet-glass. Chips go deaf under it. That's not an
  accident." · "A body is a garden. Leave it and it goes to seed."

### Bram Tull · cooks for the roof (Liver)
- **Backstory:** nine years a courier, fastest frame on Brightline. Came up on a dare, ate a pepper, cried, never went
  back to nine-year stretches. Cooks on a real flame and puts everyone on a "rota" that does not exist.
- **Look:** very muscular, tall; neon green mohawk with dark roots; lime tee, red jacket, purple shorts.
- **Voice:** big, quick and loud. Talks with a ladle.
- **Lines:** "Taste-feeds are a picture of food sent down a wire. This is food." · "Feed makers pay good money to know when
  you're hungry. Up here you're just hungry."

### June Sato · dances, mostly (Liver)
- **Backstory:** wore a Quietlight chip, got a linger score of 98 and a picture of a cake. Knew Rue. Her mother is a Lock-in
  three floors down; June visits her frame on the street because that is where she lives now.
- **Look:** voluptuous; pink bun with cyan tips; teal tee, yellow mini skirt, violet scarf, red shades.
- **Voice:** bright and teasing, sings half her sentences.
- **Lines:** "They study us. Not the frames. The bodies in the pods." · "We're the bad data. People who come back."

### Kesh Adeyemi · waking up (Liver, two weeks in)
- **Backstory:** four years linked. His frame "had a better life than me. Better clothes, too." Two weeks out of the pod,
  still slow on stairs, still thin, getting colour back. Some nights he wants to go back down and plug in.
- **Look:** tall, thin (not yet healthy), slight pallor; beanie, Mari's yellow coat, blue scarf, dark tee, teal shorts.
- **Voice:** quiet and careful.
- **Lines:** "The legs remember before you do." · "I walked round the whole roof this morning. Twice. Nobody clapped. I clapped."
- **Role:** the living middle of the contrast, and the player's mirror if their drift is high.

### Dagny Holm · remembers (Liver)
- **Backstory:** the oldest up there. Remembers streets with more people than frames ("elbows everywhere"). Sings the old
  songs on Fridays, off-key on purpose so nobody records them.
- **Look:** heavy, older, short; white dreads with violet tips; red tee, purple midi skirt, green jacket, orange scarf, gold shades.
- **Voice:** gravel and honey.
- **Lines:** "We're not a secret because we're bad. We're a secret because we're bad for business." · "Keep your body,
  love. It's the only one they don't make."

### Pell Varga · pod 2209, next door (Lock-in)
- **Backstory:** came to the Lullaby Rest on his own Linkday and never left the rig. Pays by the month. His door sticks
  half open and nobody has fixed it. Seen in-game lying in his pod, gaunt and pale, breathing.
- **Look:** very thin, slumped, grey short hair, pallor and eye shadows; pale blue ward gown over boxers; barefoot.
- **Voice:** a dry whisper, slow to start.
- **Lines (if you wake him):** "...Is it rent day?" · "...Close the door. The light gets into the frame." ·
  (second visit) "...The loud ones go up to the roof at night. Through the maintenance door. Don't tell the hostel."

### Ottilie Marsh · pod 2211 (Lock-in, H4)
- **Backstory:** never seen yet. A hum through the door and a feed jingle on loop. June thinks Ottilie is her age.
- **Look (preset ready for H4):** thin, long brown hair, lilac shift gown over underwear.

### Example preset (Pell, as stored)
```json
{ "v": 2, "type": "lockin", "kind": "lockin",
  "body": { "gender": 0.7, "age": 0.45, "weight": -0.95, "muscle": -0.95, "firmness": -0.8, "butt": -0.7, "pecs": -0.6, "vshape": -0.5, "height": 0.2 },
  "face": { "cheeks": -0.8, "cheek_hollow": -0.9, "eye_bags": 0.9 }, "posture": -0.9,
  "skin": { "tex": "skin_light", "tone": "#e6e0dc", "pallor": 0.85, "shadows": 0.8 }, "eyes": "#7c7f86",
  "hair": { "id": "hair_short02", "color": "#8d8d8d", "color2": "#8d8d8d", "mode": "solid" },
  "under": { "id": "under_boxers", "tint": "#bdbdbd" }, "outfit": { "id": "gown_ward", "tint": "#cfe3f2", "sheer": 0.3 }, "shoes": { "id": "" } }
```

## 7. Rules for later phases
- PG always: underwear is the minimum, gowns may be sheer only over underwear, no nude option, nothing anatomical.
- Livers are never preachy and Lock-ins are never mocked. The contrast does the talking.
- One shared asset cache; reuse garments across NPCs (H3 uses tee, coat, jacket, scarf, shorts, two skirts, beanie, shades).
- NPC humans: no shadows, phone-fps first. A scene with 6 humans must hold 60 fps at the cap.
