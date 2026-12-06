# Sandbox S8 — checkpoint (look-out camera + contract kiosk)

## DONE
- **Task 0 "Look out"** (all 5 home tiers, sandbox only). A "◫ Look out" pill beside the clock at home plus a "Look out"
  interactable at the window. `lookOut()` in js/game/sandbox.js eases (0.9 s, smoothstep) from the current camera to a low pose
  facing the window via `rig.fixed` (pos/look/fov lerped each frame), hides the player frame and most HUD (`.hf-looking` in
  hud.css), and the pill becomes "Back". Back, walking, a panel or leaving home eases/drops it back. Pose per tier from
  `ROOM_SPECS.win`: landscape fov 50 fits the window width, portrait fov 74 fits its height and steps half a pane off the
  centre mullion. Screens: scratchpad/s8/{L,P}_<tier>_look*.jpg (penthouse portrait frames the statue nicely).
- **Contract kiosk** (§3 rung after bots):
  - Data `js/data/kiosk.js`, pure engine `js/sim/kiosk.js`, game_state actions `kioskState, leaseKiosk, postKiosk, kioskSlot
    (repeat|cancel), payKiosk, kioskWake`, `hud().kiosk`. Saved in `sandbox.kiosk`; older saves get an unleased kiosk. All sandbox-gated.
  - **Gate**: Trusted (rep ≥ 50) with any faction (the existing `repTier` "trusted" bar the market already uses). In the
    harness that lands day 9–14 (typical player has 2 Skitters then).
  - **Levels**: Street stall 2,000 cr lease, 60/day, 2 slots, street · Contract kiosk 6,500 (L12) 130/day, 3 slots, +pro ·
    Dispatch booth 15,000 (L15) 240/day, 4 slots, +elite · Rider hub 32,000 (L18) 480/day, 6 slots. Pull 1 → 1.15 → 1.3 → 1.4.
  - **Jobs**: 5 leads a day (refresh at the 06:00 roll, deterministic per seed/day), street 130–190 / pro 320–440 / elite
    700–920 cr. Post as **Commission** (free, keep 13%) or **Sourced** (pay 35% up front, keep 55%; a fail loses the fee).
    Riders pick up after `wait / pull` (60/90/120 min) and run 120/180/240 min; fail 6/10/15% × (1.3 − 0.6·standing).
    **Standing** 0–100 (starts 40): +1/+2/+3 per success, −5/−8/−12 per fail; it scales pickup speed (×0.7–1.3) and fail risk.
    Faction rep is NOT touched by rider fails (hostility rules key off it; I kept the risk inside the kiosk).
  - **Repeat** (default on) re-posts the same kind of job when one finishes; a sourced repeat pays the fee again, or waits
    ("Needs N cr to source"). Cancel while waiting refunds the fee; a running job can't be cancelled.
  - **Away queue** copied from S4: Linked minutes fill a 6 h budget, Unlink/sleep spend only that. **Upkeep** bills at every
    06:00 roll (including sleep-spam); unpaid → `owed`, riders stop picking up until paid (panel button / toast).
- **UI**: `js/ui/panel_kiosk.js` = the `kiosk` panel (lease card with the gate when unleased; head line, standing bar + fail
  risk, posted job cards with progress/Repeat/Cancel, today's leads with Commission/Source buttons, upgrade row). Also a
  **Kiosk** tab in the room terminal once leased. Portrait = one column (css/portrait.css). HUD chip "Kiosk ±N cr today"
  under the Bots chip. Wake toast after Unlink/sleep: "Kiosk: N jobs · ±cr" + worked-of-away, fails/fees lost, upkeep, owed.
- **Street**: the kiosk stands in Aurum at (−26, 22) (sandbox only, built with the Brokerage/Agency), violet ring, minimap pin
  **K**, label "Contract kiosk · for lease" / "Your contract kiosk". When leased, 2–4 rider frames (civ kinds, merged far LOD,
  no shadows) queue in front of it; every 10–18 s the front one walks off on a job and rejoins at the back (botviz.js).
- **Harness** `node tools/sim/bots.mjs --days 30` now models faction rep from the hand contracts (needed for the gate) and has
  kiosk runs. Kiosk policy: lease once Trusted (the bot shop keeps the lease, then the Contract-kiosk upgrade, in reserve),
  upgrade when affordable, fill slots with the best lead, sourced when the fee leaves the reserve intact.
  cr per real minute (= per game hour):
  | Run | lease day | d15 hand / bots / kiosk | d25 | d30 | kiosk total net |
  |---|---|---|---|---|---|
  | hand + bots + kiosk, climbs homes (typical) | 12 (L12, 2 Skitters) | 168 / 14 / 17 | 276 / 60 / 29 | 204 / 120 / 28 | +4,767 (K1) |
  | hand + kiosk, no bots | 11 | 168 / 0 / 27 | 276 / 0 / 21 | 204 / 0 / 60 | +8,568 (K2) |
  | hand + bots (S7 typical, no kiosk) | — | 168 / 21 / 0 | 276 / 73 / 0 | 204 / 120 / 0 | — |
  | idle Rider hub, 6 slots, game left open | — | 97–199 (avg ≈ 140) | | | plateau |
  | EXPLOIT sleep-spam with a Rider hub | — | 0 income, −480/day upkeep | | | ≤ 0 |
  Reading: the kiosk arrives right after the first bots and adds roughly a bot fleet's worth early, never more than half of hand
  play. With the kiosk the typical player reached the penthouse on day 19 instead of 21. The ceiling is the Rider hub at ≈ 140 cr
  a game hour (~52k invested), next to the maxed fleet's ≈ 170 (~100k): together ≈ 310/h, so the penthouse's 520 a night is
  under two hours of passive income. Values are fixed (not level-scaled) and slots are capped, so it plateaus.
- Note: modelling rep raised the harness's hand numbers (rep payMul up to ×1.2 at Honored), so the S4/S7 tables read a bit higher.
- Tests: `node tools/sim/test.mjs` 39/39 (new S8 test: gate, lease/upgrade/level gate, commission vs sourced fees, slot cap,
  cancel refund, rider work on game time, repeat, away cap on sleep, spam earns nothing but costs upkeep, fails, upkeep debt stops
  pickups, persistence, S7 saves, story untouched, harness: lease day 8–18 with 2+ bots, kiosk < 50% of hand every day, hub plateau
  < 220, spam ≤ 0). Falsified: removing the away cap fails the test.
- CDP (metal) 915×412 + 412×915: look-out on all tiers, kiosk gate panel, lease + post, riders queueing, HUD chip, wake toast,
  terminal Kiosk tab; 0 JS errors. Story New Game runs intro cards + HIRA beats, no kiosk/lookout/botviz, HIRE decal.
  Drivers: scratchpad/s8/{lookout,kiosk,story,dbg}.mjs.

## NEXT
- Kiosk panel doesn't tick live while open (the game pauses under panels, like the Bots panel).
- "Today −58 cr" right after sourcing reads harsh; it's honest (fees are spent before the keep arrives).
- Riders that leave the queue pop back 3 m behind the line rather than walking the whole way back.
- Nothing ties rider fails to faction rep (deliberate, see above). If wanted later: −1 with the job's faction on a sourced fail.
- Look-out has no drag-to-pan; a gentle yaw drag while looking out would be nice.
