# Sandbox S4 — checkpoint (worker bots)

## DONE
- **Task 0** (a0db11c2): portrait home framing. `js/engine/camera.js` has a per-orientation default view, `rig.view = { l, p }`
  (yaw, pitchBias, distScale; reset and isDefault use `yawHome`). Sandbox home in portrait: yaw −0.6 (a 3/4 view from the
  terminal corner), pitch +4, dist 1.6 / 1.8 / 2.0 per tier (`distP` in roomLayout). The whole room shows: bed top-right, terminal
  bottom-left, the window wall across the top. Landscape is unchanged (pixel diff ≈ animation noise). Story never sets `view`.
- **Bots sim**: `js/data/bots.js` (models, upgrades, dock, away cap), `js/sim/bots.js` (pure engine), game_state actions
  `botsState, buyBot, upgradeBot, repairBot, sellBot, renameBot, upgradeDock, botsWake` and `hud().bots`. Saved in `sandbox.bots`;
  older sandbox saves get an empty fleet. All sandbox-gated.
  - Bots work on game time: every Linked minute (`tick`) runs them **and fills an away queue** 1:1, up to **6 h**
    (`BOT_AWAY_CAP`). Time jumps (Unlink, sleep, `advanceMinutes`) run them only for what's queued. So sleep-spam and Unlink-spam earn nothing,
    and the offline earnings per sleep are capped.
  - Each job rolls a breakdown (deterministic `rngFor(seed,'bot',uid,jobN)`): down for the fix time, repair auto-paid; if you
    can't pay, the bot stays broken until you repair it from the panel.
- **Numbers** (cr/game-hour = cr per real minute, since 1 s = 1 game min):
  | Model | Lv | Price | Job | Pay | Break | Fix | ≈ cr/day |
  |---|---|---|---|---|---|---|---|
  | Skitter C-1 courier | 2 | 700 | 2h30 | 14 | 8% | 30 cr / 2h30 | 103 |
  | Dash R-2 runner | 5 | 1,900 | 2h30 | 34 | 6% | 70 / 3h | 267 |
  | Mule H-3 hauler | 10 | 4,400 | 4h | 72 | 5% | 160 / 4h | ~410 |
  Upgrades per bot, 3 levels each: Speed −10% job time per level (cost 30/55/90% of price), Reliability −25% breakdowns per level (25/45/75%).
  Dock: Wall hooks 2 bots → Charging dock 3 (1,200 cr, Lv5) → Twin dock rack 5 (3,600 cr, Lv9). Sell = 40% of price.
- **Harness** `node tools/sim/bots.mjs [--days N]`: real sandbox sim, hand play modelled as one best street/pro contract per
  6.5 real min (×1.15 cr for kill drops, ×1.6 XP), 07:00–23:00 then sleep. 30 days (≈6.5 real hours) — hand vs bots, cr per real minute:
  - hand only: d3 L4 hand 39 / bots 0 · d5 L6 hand 73 / bots 0 · d10 L11 hand 111 / bots 0 · d15 L14 hand 164 / bots 0 · d20 L17 hand 183 / bots 0 · d25 L20 hand 240 / bots 0 · d30 L22 hand 173 / bots 0 | final {"cr":63912,"realMin":390,"botNet":0}
  - hand + bots, frame first: d3 L4 hand 39 / bots 10 · d5 L6 hand 73 / bots 10 · d10 L11 hand 111 / bots 27 · d15 L14 hand 164 / bots 63 · d20 L17 hand 183 / bots 85 · d25 L20 hand 240 / bots 135 · d30 L22 hand 173 / bots 123 | final {"cr":1183,"realMin":390,"botNet":25846}
  - hand + bots, bots first: d3 L4 hand 39 / bots 10 · d5 L6 hand 73 / bots 17 · d10 L11 hand 111 / bots 30 · d15 L14 hand 164 / bots 65 · d20 L17 hand 183 / bots 97 · d25 L20 hand 240 / bots 111 · d30 L22 hand 173 / bots 152 | final {"cr":2000,"realMin":390,"botNet":26658}
  - idle at home (L5, 3000 cr, game left open): d3 L5 hand 0 / bots 21 · d5 L5 hand 0 / bots 20 · d10 L5 hand 0 / bots 29 · d15 L5 hand 0 / bots 23 · d20 L5 hand 0 / bots 44 · d25 L5 hand 0 / bots 46 · d30 L5 hand 0 / bots 43 | final {"cr":1424,"realMin":479,"botNet":15904}
  - EXPLOIT sleep-spam, 5 maxed Mules: d3 L12 hand 0 / bots 0 · d5 L12 hand 0 / bots 0 · d10 L12 hand 0 / bots 0 · d15 L12 hand 0 / bots 0 · d20 L12 hand 0 / bots 0 · d25 L12 hand 0 / bots 0 · d30 L12 hand 0 / bots 0 | final {"cr":0,"realMin":5,"botNet":0}
  - EXPLOIT unlink-spam 30m ×32 then sleep, 5 maxed Mules: d3 L12 hand 0 / bots 0 · d5 L12 hand 0 / bots 0 · d10 L12 hand 0 / bots 0 · d15 L12 hand 0 / bots 0 · d20 L12 hand 0 / bots 0 · d25 L12 hand 0 / bots 0 · d30 L12 hand 0 / bots 0 | final {"cr":80,"realMin":130,"botNet":0}
  - idle 5 maxed Mules, game left open: d3 L12 hand 0 / bots 171 · d5 L12 hand 0 / bots 167 · d10 L12 hand 0 / bots 171 · d15 L12 hand 0 / bots 176 · d20 L12 hand 0 / bots 157 · d25 L12 hand 0 / bots 180 · d30 L12 hand 0 / bots 166 | final {"cr":81000,"realMin":479,"botNet":80920}
  Reading: hand stays ahead the whole way (bots ≈ 25% of hand at day 3–10 and ≈ 50–70% by day 25–30, after sinking every credit into them).
  The ceiling is 5 maxed Mules ≈ 170 cr/real-min (~100k invested), a plateau, not a runaway. A Skitter pays back in about 2 real hours
  of play, a Dash in about 2.5. Exploits earn 0.
- **UI**: `js/ui/panel_bots.js`: the `bots` panel (Bot Brokerage, shop first) and the room terminal's new **Bots** tab (fleet first). Fleet
  line (bots, ≈cr/day, today, away queue), per-bot card (rename inline, status, job progress bar, Speed/Reliability/Repair/Sell), models, dock.
  Portrait is one column. HUD chip "Bots +N cr today" under the clock (sandbox with bots only). Wake toast after Unlink/sleep:
  "Bots: 4 jobs · +76 cr · Worked 5h 33m of 12h 10m away · 1 breakdown (−30 cr)" plus any broken bots by name.
- **Bot Brokerage kiosk** in Aurum Plaza at (−16, 24), gold-ringed and built only when `HOME.sandbox` (generalised `kiosk()` in plaza.js).
  The title backdrop builds Aurum before the mode is known, so `districts.boot()` rebuilds Aurum once in sandbox when the kiosk is missing.
- Tests: `node tools/sim/test.mjs` 35/35 (new bots test: gates, earning, away cap on sleep, spam earns 0, unpaid breakdown, persistence,
  story untouched, harness assertions: bots < 50% of hand per minute in 10 days, exploits 0 jobs, plateau < 260). cloudsync 19/19.
- CDP (metal) 412×915 + 915×412: kiosk, brokerage before/after buying, HUD chip, wake summary, terminal Bots tab, portrait home tiers.
  Story New Game still runs its intro cards and HIRA beats. No brokerage, bots, chip or view in Story; Pod 4471 unchanged; 0 JS errors.

## NEXT
- Bots are abstract (no 3D bot in the room or on the street). A docked bot model on the home dock + a Skitter scuttling in Aurum would sell it.
- "≈ cr a day" assumes 24 h of work; with the away cap a real day is closer to 16–22 h worked.
- Headless Chrome kept serving stale JS/CSS between runs even with setCacheDisabled; restarting `cdp` fixed it.
- Contract kiosk/commission (§3 next rung) can reuse the fleet ledger.
