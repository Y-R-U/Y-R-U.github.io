# Sandbox S11 — checkpoint (telemetry-chip thread)

## DONE
- **Firm**: Quietlight Human Factors. Booth = kiosk on Brightline at (-9.5, 52) (sandbox only), minimap pin **Q** once the offer is made.
  Tech: Noor Abara. Data `js/data/chip.js`, pure sim `js/sim/chip.js`, game_state actions `chipState, chipOffer, chipFit, chipRemove,
  chipDecline, chipTalk, chipChoose, chipTrack, chipLead, chipSeen, chipFeedPerk`. Saved in `sandbox.chip`; older saves get `newChip()`
  (offer not yet made).
- **Offer**: from Day 3 and level 3, the next free moment in a street district shows a non-blocking message card (`ui.hud.message`,
  auto-hides 16 s): "Show me the booth" (turns tracking on) / "Not now". Declining costs nothing; the booth always offers again.
- **Stipend**: pays for *linked* game minutes only (`chipLive` in sim.tick; Unlink/sleep log nothing = the S10 lived-time rule),
  0.07 cr/min × 1.09^(lv−1), capped at 112 h a week → full week ≈ 609 cr at L4 ≈ one day of hand play (~10% of hand income).
  Paid on every 7th 06:00 after fitting with an increasingly odd note. HUD chip "◯ Chip · pays in Nd" (tap = journal; dot = new lead).
- **Thread** (needs the chip fitted; removing pauses it, refitting resumes):
  1. 2nd morning after fitting: "Linger score 94 … Thank you for staying!" → lead Tess
  2. Tess (Socket, 16–04): half-price feed popped up every time she reached for Unlink → Vee
  3. Vee (Lacquer, 10–22): chipped clients book on the same lonely evenings → Dov
  4. Dov (Nexus parts counter, 08–20; intercepts the bazaar tap): "linger windows" column; a courier carries the weekly drop
  5. **Data drop: Quietlight** street courier contract on the board (Brightline) → THE LABEL card: Quietlight → the Linger Index
  6. Rue Calder by the Aurum boulevard (npc_boulevard site), only 22:00–04:00 (resident with a `when`, respawned on the hour change):
     reveal + choice. **Keep** = Panel Gold stipend ×1.5 · **Remove** = chip out, no refit, taste-feeds last 25% longer ·
     **Turn it around** = stipend ×0.5 + a "Rue's drop" courier on the board every game week (pay ×1.6).
- **Journal** panel `chip` (js/ui/panel_chip.js): status, lead with hours + Track toggle, numbered notes, ending, fit/remove at the booth.
  Objective marker/minimap diamond only while tracking and a beat is active (venue door in the street, the NPC inside).
- Short-landscape dialogue choices compacted (sandbox only) so three choices fit at 915×412.
- Tests: test.mjs 42/42 (S11 test: story refuses, offer gate/once/decline, stipend timing + light week + sleep-spam 0, beat order,
  data drop, label, save/load, each ending, Rue weekly drop, pause/resume, old saves). Falsified (%7→%6 fails). cloudsync 19/19.
- CDP (metal) 412×915 + 915×412, 0 JS errors: scratchpad/s11/{P,L}_{1_offer,2_booth,3_fitdlg,4_journal,5_aurum_lead,6_tess,7_board,
  8_label,9_rue,10_choice,11_end,12_journal_end}.jpg, sheets sheet{P,L}.jpg. Story New Game: intro cards + HIRA beats, no chip runtime,
  no booth. Drivers scratchpad/s11/{chip,story}.mjs + run.sh.

## NEXT
- Vee and Dov beats were driven through the sim in the CDP run (Tess and Rue were walked/tapped for real).
- Story's own 3-choice dialogues (Rook) may clip at 915×412 the same way; the compact CSS is sandbox-scoped.
- Contract `badge` doubles as "Suits your X" in the board UI, so Voice Hunt/Crackdown cards read "Suits your Voice Hunt" (pre-existing).
