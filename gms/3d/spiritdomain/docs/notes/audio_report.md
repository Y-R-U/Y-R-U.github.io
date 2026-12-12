# Lane 10: audio report

All sound is procedural Web Audio. There are no audio files.

## Files
- `js/audio/engine.js` builds the graph on any BaseAudioContext. Graph: music and sfx buses → master → compressor (−12 dB, 12:1, 3 ms) → tanh soft clip (ceiling 0.94) → out. A cheap two-delay filtered-feedback "space" send stands in for reverb (no convolver). It also holds a shared 1 s noise buffer, makes a fresh bit-crush WaveShaper per voice from cached curves, and caps voices at `MAX_VOICES = 22`.
- `js/audio/synth.js` has the `tone` and `hiss` voice builders and the music instruments (`INSTR`).
- `js/audio/sfx.js` has 51 recipes plus `material(kind)`, which maps a breakable kind to glass, metal, wood, stone or soft.
- `js/audio/palettes.js` has one palette per dimension plus the Sanctum. `paletteFor(k)` loops zones past 10 (for endless).
- `js/audio/music.js` is the generative scheduler. Its `schedule(until)` is driven live by a 100 ms interval with a 350 ms lookahead; offline tests call it once.
- `js/audio/index.js` exports `createAudio(game)`, which wires the event bus, settings, mode, foe count, fires and UI. It also exports `createPlayer(E, listener)`, which handles throttle, heat, voice cap and distance pan and falloff.
- `tools/audio.html` is the audition board: buttons for every sound, every zone palette, intensity, the boss layer, a drone-brighten button, ducking and a live peak meter. It also has a "Run level check" button (`?levels=1` runs it at load).
- `tools/audio_node.mjs` builds everything on a fake AudioContext that throws on any non-finite param. `--break` injects a NaN, and the gate then fails.
- `tools/audio_cdp.mjs` has three modes: `levels`, `game [url]` and `touch`. It uses http 8826 and cdp 9326.

## Engine rules (CONTRACT.md)
- **Unlock:** `pointerdown`, `touchend` and `keydown` listeners stay on `window` (capture, passive) for the whole page life. Every gesture resumes the context if it is not running. The first gesture sets `navigator.audioSession.type='playback'` and only then creates the context, and plays a 1-sample primer.
- **Hidden tab:** the master goes to 0, then the context suspends after 250 ms. It resumes when the tab is visible again.
- **Settings:** these live in the existing `spiritdomain.settings.v1` object (`game.settings`, saved by `api.set`).
  - Existing keys: `music` (0.7) and `sfx` (0.8). Bus gain is the slider value squared, and music is also ×0.8. At the defaults that gives music ≈ 0.39 and sfx 0.64.
  - New keys: `mute` (defaults to false) and `vol` (master, defaults to 0.8; it has no slider). Both are filled in with `??=` when audio starts.
  - Changes are picked up within 100 ms. Dragging the Sound slider plays a preview click.

## Sounds (event → sound)
- **Combat:** `slash` → swing, one of seven per weapon class (sword, greatsword, daggers, spear, hammer, scythe, staff) shaped by `heavy` and `combo`. `hit` → hit (louder for boss or heavy hits; skipped for dot ticks). Crits get a crit ping.
- **Kills:** `kill` → an anomaly death: a bit-crushed pitch collapse plus a stutter. Elites get a reversed swell and a glitch burst. Purified kills get a chime.
- **Player:** `hurt` (normal and big), `dash`, `dodge`, `heal`, `shield`, `block`, `freeze`.
- **Pickups:** `pick` → mote, xp, coin or heart. The pitch climbs during a pickup streak. `loot` is an arpeggio that gets longer with rarity and adds a shimmer at rarity 3 and up.
- **Progression:** `level`, `offer`, `boon` (fusion version has a low swell), `orbFull` (the button glow), `denied`.
- **Domain:**
  - `domainCharge`: a breath in.
  - `domainWave`: a 3 s swelling low-pass whoosh with a sub drop and a rising overtone stack, for the zoom-out. It also brightens the border drone.
  - `domainSettled`: a chord, with a bigger chord on the last stage.
- **Breakage:** `break` is chosen by material from `zone.breakables[id].kind`. `crash`, `explode` and `ignite` have their own sounds.
- **Fire:** one shared crackle bed plus at most 4 pops per 100 ms, panned to the nearest fire. Its weight comes from `S.fires` and `zone.fires` within 30 m, capped.
- **Anomalies:**
  - `spawn`: a crushed square-wave glitch stutter (within 18 m only).
  - `hop`: a reversed swell into a crushed click.
  - `gridStep`: a crushed tick.
  - `foeStrike`, `tell` (rising whine) and `land` have their own sounds.
- **Bosses:** `bossIntro` (mini version is quieter), `bossPhase`, `bossDying`, `bossGone` (mini has no fanfare). `quake`, `inhale`, `doorSlam`, `strike` and `blast` are also covered.
- **End of run:** `death`, `complete`.
- **UI:** any `<button>` click plays a click. ok, back and resume play a softer "back" sound.
- **Anti-mush:** each sound has a minimum gap (`GAP` table, 30–200 ms). A heat term lowers the gain of fast repeats. Sounds beyond 28 m are dropped. Gain falls off as 1/(1+d²/160). Over 22 voices, non-essential sounds are dropped. Hurt, boss, domain, level and death sounds always play.

## Music design
- **Palette:** each one has a key, scale, tempo, meter, chord progression, lead instrument, pad timbre, drone wave and detune, a bass-pulse pattern and a drum pattern.
  1. Ashfall: D aeolian, 64 bpm, bells over a warm saw pad.
  2. Drowned: C dorian, 56 bpm, glass.
  3. Neon: F# minor pentatonic with a ♭5, 92 bpm, square arps.
  4. Overgrowth: E hirajoshi, 70 bpm, woodblock and marimba.
  5. Last Platform: B harmonic minor, 60 bpm, glass and choir.
  6. Slagworks: A phrygian dominant, 84 bpm, FM metal and clanks.
  7. Saint Vesper's: G aeolian, 50 bpm, organ and choir.
  8. Carnival: E♭ harmonic minor, 108 bpm in **3/4**, detuned music box.
  9. Inverted Heights: C# whole-tone, 72 bpm, reversed swells.
  10. Folded Throne: C locrian, 58 bpm, the lead rotates through every other zone's instrument.
  - Sanctum: F lydian, 52 bpm, soft bells, no fight layers.
- **Layers:** the drone (the domain border), calm (pad every 2 bars plus a random-walk lead), pulse (bass), drums, and boss (a low tritone saw pad, heartbeat kicks and toms).
  - Intensity is the smoothed count of live foes within 14 m divided by 12. The pulse fades in at 0.12–0.5 and the drums at 0.45–0.85. The calm lead thins as intensity rises.
  - The boss layer plays while `S.boss` or `S.mini` is alive and not dying.
- **Drone:** three oscillators (root, detuned fifth, sub) through a low-pass with a slow LFO. Its cutoff rises 18% per domain stage. On `domainWave` it opens to 4× and the gain swells, then it settles a notch brighter.
- **Mode:**
  - Zone key: `sim.state.zone.id`, falling back to `meta.zone`, then 1. Sanctum mode, and gear opened from the Sanctum, use the Sanctum theme.
  - Title uses the zone palette at zero intensity.
  - Pause, boons and in-run gear duck the music to 0.45; the end screen ducks it to 0.6.
  - Zone changes crossfade over about 2 s, and old nodes are stopped and disconnected.
- **CPU:** about 2–6 short-lived voices per eighth note. The only persistent nodes are 4 drone oscillators and the crackle bed.

## Hooks added to shared files (exact lines)
- In `js/main.js`, after `import { SHOTS } from './shots.js';`:
  `import { createAudio } from './audio/index.js';`
- In `js/main.js`, after the `game.api = api; ... game.persist = persist;` line:
  `createAudio(game);`
- In `js/ui/screens.js` `settings()`, this:
  `${sl('music', 'Music')}${sl('sfx', 'Sound')}</ul><p class="fine">No sound in this build yet. The sliders are remembered.</p>`
  became:
  `${tog('mute', 'Mute all sound')}${sl('music', 'Music')}${sl('sfx', 'Sound')}</ul>`
  The panel still fits at 844×390; see `docs/notes/shots/audio_settings_844x390.png`.

## Tests run (all passing)
- `node tools/audio_node.mjs`: 51 recipes and 13 palette keys (10 + Sanctum + 11 + 23), each at 4 moods, about 3.7k nodes, 0 problems. `--break` fails as intended.
- `node tools/audio_cdp.mjs levels`: every sound, every palette in calm, fight and boss, plus a 70-sound unthrottled pile-up, rendered offline at default settings. Nothing clips; the max peak is −4.8 dBFS (the boss intro). Nothing is silent (the quietest is the fire pop at −36 dB). Music peaks run −5 to −12.7 dB, with RMS around −20 dB.
  - A shared crusher node that wired every crushed voice together was found this way and fixed.
- `node tools/audio_cdp.mjs game`: boots with no console errors. The context is absent before any gesture and running after a keydown. An analyser on the master hears sound in 100% of frames. The bot run at `?auto=1&stage=3&lvl=8` passed: pre-limiter peak −8.1 dB, 7–11 voices live.
- `node tools/audio_cdp.mjs touch`: on the 844×390 touch emulation, a touchend unlocks the context. The settings Mute toggle sends the master to 0. The Sanctum switches the music key to `sanctum`.

## Weak or unverified
- **Nobody has listened to any of this.** Every level is measured, but the taste is not judged. In particular: whether the glitch and kill sounds are too harsh, whether the expand whoosh is grand enough, and whether the lead melodies wander. Use `tools/audio.html` to audition.
- Not checked: a real phone, the **iPhone silent switch** (`audioSession` is set but untested on a device), the Android touch unlock on hardware, and Bluetooth latency.
- The hidden-tab suspend and resume path has not been exercised in a test.
- Audio CPU cost on a phone is not measured, so any perf claim is unverified. Note the fake-context node count is an upper bound for a test, not real cost.
- The `spawn` glitch fires for every spawn within 18 m, throttled to one per 110 ms. In heavy surges it may still be busy.
- The `vol` master setting has no slider; only Mute is exposed.
- New events from lanes 5 to 9 (new boss moves, secrets, companions) have no sounds yet. Add a `case` in `js/audio/index.js` and a recipe in `sfx.js`.
