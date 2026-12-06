# Sandbox S6 — checkpoint (polish pass)

## DONE
- **Bots visible** (`js/game/botviz.js`, sandbox only). Look per model: Skitter = scrap_rat ×1.6 in courier orange, Dash = civ_worker ×0.52
  in cyan, Mule = brawler ×0.46 in violet. Merged, far LOD, no shadows: one draw call per bot.
  - Where a bot is comes from `botWhere(b)` in `js/sim/bots.js`: the first 20% of each job = `dock` (charging), down or unpaid = `broken`,
    otherwise `out`. The Bots panel now says "Charging at the dock" in that window.
  - Home: `dockSlots(tier, n)` in capsule.js lays out one pad and wall hook per fleet slot along the window wall (2/3/5, with collision).
    Docked bots idle on their pad. Broken bots lie collapsed (the `die` pose, held) with a flickering spark. Bots that are out are absent.
    Upgrading the dock rebuilds the room. `HOME.sandbox.dock()` gives the slot count.
  - Aurum: up to 3 couriers for the bots that are out, walking the plaza ring (r 17) or the boulevard lanes on nav routes. There are none
    when no bot is working.
  - The set of bots re-syncs every 2 s and on every district swap. Home is 73–84 calls in landscape. Aurum is +3 calls over its usual count.
- **Neutral fixer**: Sandbox twist choices speak as **Ines Ferro · Open Work · contract desk** (`SANDBOX_FIXER` in data/missions.js,
  holo human portrait seed 41, hue 172). The "Tell no one. Especially Mara." tagline becomes "Tell no one." in sandbox. The rng pick is
  unchanged, so Story boards are identical. In sandbox the coach hint says "the contract terminal". Mara's generic barks
  (accept/success/fail/heat…) still play. They name nobody, so they read as the desk's voice.
- **Owned Base Frame**: `createRobot({ owned })` → `rentalMats({ owned })` swaps in `ownedDecalTex()` (the same atlas, with a teal LINKDAY R-1
  chest plate and a PERSONAL FRAME back plate in place of HIREFRAME). `frames.js` passes `frame.base`, and the body key includes `:base`.
  The Warehouse figure shows a teal R-1 plate instead of "HIRE". Rentals and Story keep HIRE (verified: Story material `rental_decal`).
- **Brightline day view** (capsule.js VIEW_GLSL, glass-tower branch): deeper reflectance, darker pane bottoms, per-tower brightness spread,
  dark mullions and spandrels by day, a contrast curve (pow 1.45), less day haze. Apartment `hazeDay` is 0.3/0.42/0.62.
  The view region is ~27% darker with the towers reading blue. **Night is pixel-identical** (measured mean/std 86.1/53.9 before and after).
- **Legacy "Pass the Frame"**: hidden in Sandbox. `succession()` returns `reason:'mode'`, and the legacy view has `succession:null, voices:null`
  (the five Voices are Story post-game). The right column shows a one-line note. The Legacy board itself stays.
- **Minimap pins**: lettered, edge-clamped pins: **S** (pink) The Socket, **B** (gold) Bot Brokerage. These ids exist only in sandbox.
- **Booth vs repair kits**: the old 12 × 1.09^lv was below one kit (20 × L) and also gave a full frame repair. Now it is
  **25 × L(level)** (1.25 kits, still under 2.5 kits = a full heal by kits) and **3 charges per game day**
  (`sandbox.charges {day,n}`, refills at the 06:00 roll). The panel shows "N left today". The toast "Booths are cooling down" appears
  when it runs out, and the booth label switches.
- **"≈ cr a day"**: `BOT_DAY_HOURS = 20` (07:00–23:00 Linked + a 6 h away queue while asleep). The fleet line has a tooltip saying so.
- Tests: `node tools/sim/test.mjs` 37/37. The new S6 test covers no Mara on 300 sandbox boards against Story keeping the tagline, no
  Succession, the legacy view hiding, charge > kit and < 2.5 kits on the L curve, the 3/day cap and its refill, botWhere states, and the
  20 h per-day. `cloudsync.mjs` 19/19.
- CDP (metal) 915×412 + 412×915: home capsule + apartment day/night with dock bots (charging/broken), walkers in Aurum, minimap pins,
  owned chest plate close-up, Warehouse figure, Socket run (charge works, 99 calls). Story New Game runs its intro cards + HIRA beats,
  no botviz, HIRE decal. 0 JS errors. Drivers: scratchpad/s6/{home,street,chest,story,socket,dbg}.mjs.

## NEXT
- Walkers ignore the player and crowd (they pass through them). They're cosmetic, so it's fine.
- The Heir Core rank still shows in the sandbox Legacy tab (generic Legacy stat), so the Story name leaks a little.
- The Socket's charging note sits below the fold of the feed grid in landscape.
