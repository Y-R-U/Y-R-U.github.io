# Sandbox S10 — checkpoint (property + investing)

## DONE
- **Task 0** (a525ec74): side-panel (salon) header title 15px/ellipsis, portrait 14px + compact credits pill, no overlap in
  either orientation (other header-pill panels already wrap the extra row in portrait). Live sandbox panels: bots / kiosk / room /
  exchange keep the sim clock + day/night running while open (sandbox, no contract, not fighting; `LIVE_PANELS` in game.js) and
  refresh every 1 s via `ui.panel.refresh()` (keeps scroll, skips while a finger is down or an input has focus). Look-out drag:
  `rig.fixed.drag` hook in input.js, ±0.32 rad yaw / −0.16..+0.2 pitch, eased, content follows the finger. Showroom sofa sitter
  faces the plinths and sits (y 0.02).
- **S10 property + investing** (sandbox only, Story untouched):
  - Data `js/data/property.js`, pure engine `js/sim/property.js`, game_state actions `propertyState, letRoom, unletRoom, buyShare,
    sellShare, exchangeState, exchangeTrade, propertyWake, venuePerk, incomeToday`; `hud().income/incomeTip`. Saved in
    `sandbox.prop` / `sandbox.ex`; older saves get empty ones.
  - **Lived-time rule** (the S4 away-queue idea): rent and dividends for a day scale by the minutes of it you lived (online in full,
    Unlinked/asleep only up to a 6 h budget refilled by play). Exchange drift is applied only on lived hours. So sleep-spam pays the
    lease every night and earns ~nothing: it loses money.
  - **Lettings**: any tier you've lived in (not the capsule, not your current home) can be let from the room terminal / letting agency
    **Property** tab, level 8+. Setup 600 / 1,300 / 2,800 / 5,600 (studio/apt/loft/penthouse). Each night: you pay the lease (= its rent),
    a tenant pays 2.7× rent less 15% agency fee; vacant rooms find a tenant 50%/night, stays 4–10 nights, 3% skip without paying,
    7% chance of a repair bill 1–3× rent. Moving back in ends the let; "Stop letting" gives up the lease. A tip toast after moving.
  - **Venue shares** (Exchange → Venue shares tab): Socket L10 (value 36k, 1,300/day), Lacquer L12 (24k, 860/day), Nexus Frames
    showroom L15 (60k, 2,100/day). 10% steps up to 30%, each step +8% dearer, sell back at 85%. Dividend each 06:00 =
    profit × share × trade factor (seeded per venue/day, ×N(1, .25) clamped .4–2, 12% event nights ×1.5) × lived fraction.
    Owner perk: 10% off feeds + charging (Socket), 10% off looks (salon), 5% off frames/kits/market via `nexusPrice` (showroom);
    "Part-owner · N%" toast on entering. (No 3D plaque: decided a toast was enough.)
  - **The Exchange**: Brightline kiosk at (9.5, 64), minimap pin **X**, level 6. Six fictional tickers (HLT Halcyon Transit, LRG Lullaby
    Rest Group, KSF Kessler Frameworks, NWS Neonwell Signs, PFL Pell Freight Lines, TGW Terrace Greenworks). Hourly log-step
    = drift (0.2%/lived day) + vol·z − vol²/2, news jump 1.2%/h ±6–16% (martingale, checked). Fee 1% (min 2) each side.
    72 h history → SVG sparklines; lot ×1/×10/×50; news strip. Prices advance with game time including away (max 336 steps per jump).
    **`ex.epoch++` on every createGame** so a reload reseeds the future (no save-scum foresight); prices/holdings persist.
  - HUD: one **Income +N cr today** chip (tooltip: Bots · Kiosk · Rent · Dividends) replaces the separate Bots and Kiosk chips.
  - Wake toast "Property: ±N cr" (rent after lease + repairs, dividends, stocks on paper, tenants in/out, an issue, an event night,
    lapsed leases). If the 06:00 roll happens while Linked the same toast shows then.
- **Harness** `node tools/sim/property.mjs [--days 40] [--seeds 200]` (bots.mjs now exports `run/game/kiosk` and has an `opt.prop` hook).
  Numbers (40 days, 1000 seeds for the Exchange):
  | What | Result |
  |---|---|
  | Lettings measured (60 days, 3 rooms) | occupancy 79%, ≈210 cr/day net for 4,700 setup → payback ≈ 22 days (paper 12–17) |
  | Share first step payback | Socket 28.5, salon 28.7, showroom 29.4 game days |
  | Ceiling: 3 rooms let + 30% of all venues (~44k invested), 16 h/day | avg 1,424 cr/day = **89 cr per real minute** (bots ≈170, kiosk ≈140) |
  | Typical S8 player + investor policy (from day 18 / full fleet) | lets 3 rooms + salon 30% + socket 10%; property +2,453 net by d40 (not yet paid back); never has 12k spare for stocks |
  | Sleep-spam 120 nights, full property + 120k stocks | −127,530 cr (lease, no income) |
  | Exchange buy & hold | **+5.0% ± 0.7** (sd 22, p10 −22%, p90 +34%) |
  | momentum / mean reversion / news chaser / day trader / night holder | −42 / −45 / −16 / −51 / −53 % (fees) |
  | sleep-spam buy & hold (no play) | −2.2% (fees only, no drift) |
- Tests: `node tools/sim/test.mjs` 41/41 (new S10 test: story refuses all, let gates, lease/tenant income over 30 days, wake summary,
  move-back ends let, unlet, share gates/steps/cap/perks/dividends/resale, combined chip, exchange gate/fee/flip loses, determinism
  per epoch, history cap, persistence + epoch bump on reload, sleep-spam loses money, S9 saves load, harness bounds).
  Falsified: forcing the lived fraction to 1 fails the sleep-spam assertion. cloudsync 19/19.
- CDP (metal) 412×915 + 915×412, 0 JS errors: scratchpad/s10/{P,L}_{p_tab0,p_tab1,p_wake,x_street,x_market,x_venues,x_hud}.jpg,
  sheets sheet_prop{P,L}.jpg, sheet_t0{P,L}.jpg, P_live.jpg (exchange ticks live across 06:00, toast + chip). Story New Game runs intro
  cards + HIRA beats; no property/exchange/chip in Story. Drivers: scratchpad/s10/{t0,prop,live,story}.mjs, run.sh.

## NEXT
- A real 3D owner's plaque in the venues (only a toast now).
- Penthouse letting only matters once tier 6 exists (S12).
- The typical player rarely has spare cash for stocks by day 40; the Exchange is mainly for players past the bot/kiosk ceiling.
- Inactive panel tabs show icon-only (shared wh-tabs pattern); fine but "Venue shares" is only discoverable by tapping the icon.
