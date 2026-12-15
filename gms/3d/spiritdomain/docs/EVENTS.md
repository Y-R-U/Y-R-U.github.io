# Events

`sim.drainEvents()` returns `{t:'name', ...}` records after each step. `js/main.js` hands each one to every listener
(`__game.on(fn)`); the renderer is the first listener. Add a row here when you add an event.

| t | fields | when |
|---|---|---|
| `windup` | combo, shape, dur | a swing's anticipation starts |
| `slash` | x, z, yaw, combo, shape, range, arc, width, fwd, heavy, color, cls | a swing goes active. **This is the attack shape**: `arc`, `thrust`, `slam` or `shot` |
| `breakHit` | id, dmg, x, z, team | a hit landed on breakable `id` (not emitted for fire ticks) |
| `break` | id, stage, from, x, y, z, team, big | breakable `id` moved to stage 1 cracked, 2 broken or 3 rubble |
| `rumble` | id, x, y, z, delay, depth | an unsupported piece will fall in `delay` s |
| `crash` | id, x, y, z, r, big | a falling piece landed; it is rubble now |
| `ignite` / `burnout` | id, x, y, z | a piece caught fire / its fire went out |
| `fuse` | id, x, z, fuse | a car or explosive prop is armed and blows in `fuse` s |
| `explode` | id, x, z, r, kind | it blew; things within `r` were hurt and set alight |
| `hit` | id, x, z, r, h, dmg, crit, el, src, heavy, boss | an anomaly took damage (`src` hit, skill, boon, dot) |
| `kill` | id, kind, x, z, yaw, elite, el, crit, purify, big | an anomaly died; `purify` = the domain did it |
| `spawn` / `hop` / `gridStep` / `foeStrike` | id, kind, x, z... | it appeared / teleported / moved a square / struck |
| `tell` | id, shape, x, z, r, wind, team, lob, from | a hazard began its wind-up (the red shape) |
| `land` | id, shape, x, z, yaw, r, arc, len, w, team, el, lob, shake | the wind-up ended and it hits now |
| `live` | id, x, z, r, fx, live | it stays on the ground (fire pools) |
| `blast` / `strike` / `bolt` / `sever` / `shotEnd` | positions | instant disc / falling strike / lightning / Severance line / projectile ended |
| `hurt` / `dodge` / `heal` / `stand` | dmg, big / x, z / n / x, z | player hurt / a dash beat a hit / healed / Second Wind used |
| `afflict` / `freeze` / `shield` / `block` | kind / id / on / x, z, r | status on player / foe frozen / ice plate up or down / hit refused (immune) |
| `dash` | x, z, yaw | a dash starts |
| `skill` / `decoy` | id, i, x, z, yaw / x, z, life | a skill fired / Left Lantern placed |
| `pick` | kind (mote, xp, coin, heart), v, x, z | a pickup was collected (a fined coin pickup carries `ice` seconds before it is lost, and `raw` = goes only to banked coins) |
| `level` / `offer` / `reroll` / `boon` | level / - / - / id, tier, fusion | levelled / the choice opened / rerolled / taken |
| `orbFull` / `denied` / `lean` / `surge` | - / what / - / n, stage | orb full / expand or skill refused / waited too long / post-expansion wave |
| `bossIntro` | id, name, title, line, mini, dur, x, z | a boss arrives; `state.cine` is set for `dur` |
| `bossMove` / `bossPhase` / `bossDying` / `bossGone` | id, move / phase / dur / mini | its script |
| `quake` / `inhale` / `doorSlam` | x, z, k / on / x, z, yaw | Landlord footfall / doorway pull / door |
| `beat` | id, n, bar, x, z | a beat of a boss with `def.beat` (DJ Flatline); `bar` every 4th |
| `tide` / `flood` | on, x, z, wind, islands[{x,z,r}] / x, z | Mother Undertow floods the arena; `S.safe` holds the islands while it lasts / the water lands |
| `splash` / `current` | x, z, r / on, x, z, yaw | her bell slam lands / her drag current starts or stops (`W.pull` toward her) |
| `strobe` / `riser` / `bassDrop` | on, x, z, beat / x, z, dur / x, z | Flatline's blackout (hazards with `strobe` only show on the flash) / the build-up / the drop |
| `graftCall` / `graft` | x, z / id, kind, x, z, bx, bz, n | The Gardener roots three anomalies beside her / one she absorbed (`n` = grafts so far) |
| `land` also carries `fx` | | e.g. `root` (thorn walls), `hose`, `laser`, `scratch`, `shears` |
| `rail` | x, z, yaw, len, wind | The 00:00 lights its own rail; it charges down it when the wind ends (`land` fx `rail`, ghost rails fx `express`) |
| `board` / `countdown` | on, x, z, lane, lanes, secs, x0, w / n, x, z | the departure board names a safe platform (`S.safe` holds it) / one tick of its countdown, `n` = 0 is 00:00 and the expresses run |
| `uncouple` / `whistle` | x, z, n / x, z, yaw | carriages thrown (lob `carriage`; adds climb out when they land) / the frost whistle goes off |
| `pour` / `belt` | x, z, yaw, n / on, x, z | Foreman Crucible pours (slag pools are hazards with fx `slag`) / conveyor belts start (hazards with `belt`, push in `W.dragX`) |
| `melt` / `reform` | x, z, to[{x,z,id}] / x, z, n, heal | he pours himself into moulds (foes with `body: 'mould'`, `e.mould`) / reforms from the fullest; `n` moulds survived, `heal` in mould-lives |
| `tether` | on, x, z, len | Sister Suture pins you: `S.tether` pulls you back to x,z past len |
| `beam` / `unstitch` / `suture` / `gurney` | on, x, z, yaw, n / x, z, ids / x, z, n / at[], x, z | stained-glass sweep / she unpicks parts (foes with `e.suture`) / she mends while `n` parts live / patients sit up |
| `shadows` / `spotlight` / `swap` / `shuffle` / `honk` | x, z / id, x, z, dur / a, b / on, x, z, n / x, z | Ringmaster Nobody (D8) lays his three shadows (foes `nshadow`; the real one has `link` = boss) / lights the real one / two shadows trade places / a shell-game shuffle starts/ends / a fake shadow was hit |
| `hoops` / `canopy` / `clownCar` / `mirrors` | x, z, n / x, z, r, wind / x, z, n / on, at[{x,z}] | fire hoops roll out (hazards `fx: 'hoop'`, `'track'` telegraph) / the big top drops (ring hazard, safe pole in the middle) / clowns out of a car / mirror panels rise and glint, fake shadows appear |
| `audit` / `fine` / `fineLost` / `paperStorm` / `shred` | x, z, n, items / x, z, amount / v, x, z / x, z, n / x, z, gap | The Auditor (D9) counts what you carry into `n` ledger columns / fines coins (frozen coin pickups with `ice`, `raw`) or stamps if you have under 5 / a frozen coin thawed away uncollected / paper volley / shredder walls with a gap |
| `adjust` / `invert` | n, x, z / on, secs | countdown 3-2-1, then `S.invert` flips movement for `secs` (cleared on boss death) |
| `line` | who, text, dur, x, z | a spoken line for the subtitles (`who` empty = narration). Cho'roch's intro taunt and the reveal |
| `fold` / `foldWall` | on, x, z, r0, r1, wind / id, x, z, yaw, len, w, wind, live, kind | Cho'roch folds the arena edge in (`S.fold`, ring closing r0→r1) / a city wall hinges up out of the floor (`S.walls`, `kind` = the city it came from) |
| `mirror` / `court` | on, x, z, cx, cz / x, z | he mirrors the player through (cx, cz) and strikes from the other side / he calls his gilt court |
| `reveal` / `freeze` / `glitch` / `peel` / `revealSkip` | on, x, z, dur / id, x, z / x, z, k / x, z / – | the husk sequence (`S.reveal`, `S.cine.kind 'reveal'`): starts and ends, he locks up, glitches, splits open; a skip jumps to the end |
| `mimicRise` / `mimicCopy` / `mimicEcho` / `mimicSkill` / `unfold` | id, x, z / x, z, shape, weapon / x, z, n / x, z, id / x, z | the Mimic climbs out / copies your swing / replays your trail / copies your skill 1 / its death: the fold lets go (then `complete`) |
| `death` / `complete` | cause, stage / zone, reward | the run ended |
| `domainCharge` | stage (the one coming) | `domain.expand()` accepted; 0.6 s of anticipation, nothing has moved |
| `domainWave` | stage, from, to (metres) | the front starts rolling. Sweep enemies as `domain.front` passes them; 2.3 s |
| `domainSettled` | stage, full | outline is final, camera is back; `full` on the last stage |
| `secret` | id, boss, x, z, reward | a secret was touched (F, a click or tap on it, the Examine button). main.js pays it once with `M.claimSecret`; `boss` wakes a secret mini-boss instead |
| `secretNo` | id, why, text, x, z | touched, but its condition is not met (`stage` `relic` `cleared` `final` `count` `quiet`) |
| `secretWon` | id, x, z, reward | a secret mini-boss died; it has dropped a legendary and its title is paid |
| `sanctumSecret` | id, x, z | main.js only: a Sanctum secret was clicked (they are not in the sim) |
| `petAct` | id, x, z | the companion did its thing: a spark, a song, a shield, a paper dart |
| `sniff` | k (0..1, nearer = louder), to, x, z | the Sniffer smells an unfound secret within 14 m; every 1.5 s |
| `survivorSeen` | id, x, z | a survivor shows up on the street (the domain reached their stage and is idle) |
| `survivorPack` | id, x, z, n | you came within 11 m of a guarded survivor: n anomalies (`e.guard = id`) spawn round them |
| `survivorGuarded` | id, x, z | you reached them but their pack still lives; every 4 s at most |
| `rescue` | id, x, z | you reached a survivor: main.js calls `QM.rescue` and they move to the Sanctum |

Timings live in `MOMENT` (`js/sim/domain.js`).
