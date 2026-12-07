# S14 polish pass (2026-12-08)

Plan: fix backlog items in priority order, screenshot-verify each, commit per item or two ("HEIRFRAME S14:").
Screens: /private/tmp/claude-501/s/125481234388/scratchpad/s14/

## Checklist
- [x] 0. Read MANAGER_STATE / SANDBOX.md / S13 notes; baseline fps (heaviest view)
- [x] 1. Night office windows: uniform-driven night factor; more lit windows, warm interiors, glowing blinds, darker dark rooms
- [x] 2. Portrait HUD: timer meter overlaps credits pill
- [x] 3. Venue shares tab discoverable (label on active / badge)
- [ ] 4. Room tiers 6-7 distinct from penthouse at default camera
- [ ] 5. Daytime haze on loft / sky-suite window views
- [ ] 6. Milky Way blocky up close -> smoother
- [ ] 7. 3D owner's plaque in owned venues
- [ ] Story + Sandbox boot clean from title, no console errors
- [ ] fps before/after
- [ ] Before/after sheet docs/notes/S14_polish.jpg

## Log
- baseline fps (1280x720 dpr1 high, uncapped metal: chrome flags --disable-gpu-vsync --disable-frame-rate-limit): aurum_s 560, aurum_close 569, portside 524
- lib.mjs gotcha: Network.setCacheDisabled needs Network.enable first, else CSS is served stale
- item 1 done (1d0d587c): winNight shared uniform (windows.js) set in world.applySky; office: dark share 50%->30% at night, warm tint, blinds glow warm when lit / dark when unlit, glass darker; facade lit cells 3.5%->10%. a1_* shots. fps 546/566 (noise)
- item 2 done (68377f65): portrait .hf-meter left-anchored, width leaves 128px*hs for the right column. p_meter_before/after
- item 3: exchange tabs always labelled; room terminal tabs get captions under icons on <=760px. p_tabs_after, p_room_tabs2
