# H1 — human body pipeline + character creator (notes)

Scope: tools/humans/ (headless Blender + MPFB build → GLBs in assets/humans/) and tools/character_creator.html.
No game integration. Commit heirframe paths only; never push.

## DONE
- tools/humans/build_humans.py works (≈14 s): MPFB create_human (all macros 0.5) → game_engine rig → eyes/brows/lashes,
  6 hair, 6 outfits, 3 shoes (subdiv 0). For each morph state (13 macro extremes + 17 face sliders × 2 ends) it sets the
  macro/target, calls HumanService.refit (refits rig + every asset with MPFB's own mhclo fitting) and captures body,
  asset and bone-head positions. Deltas become shape keys on every mesh (same names), bone head deltas go to the
  manifest so the page can move joints (rebind skeleton) with the morphs. Finger bones merged to 1 per finger (35 bones).
  Helper geometry stripped. Per-vertex `_hide` bitmask attribute on the body = MPFB delete_verts per outfit/shoe slot.
- First full build: body 26.7k tris, 6.2 MB; all 16 GLBs 20 MB → too big, see NEXT.
- three r180 vendored here has NO GLTFLoader. Plan: vendor r180 GLTFLoader into heirframe/js/lib/ (fetched from
  unpkg three@0.180.0, import of BufferGeometryUtils rewritten to three/addons/utils/). npx gltf-transform was denied
  by the permission classifier — do not use it; quantise in our own Python post-pass instead.

- Body decimated to ~18k tris after the keys are built (key-less copy decimated, then keys/weights/_hide rebuilt by
  barycentric projection onto the full body; head/neck protected).
- tools/humans/pack_glb.py (pure python): int16/int8 morph deltas, int8 normals, sparse when <1/3 verts move
  (KHR_mesh_quantization, three's loader handles it). Assets export without morph normals.
- tools/humans/textures.py: skins 1536 JPG, hair greyscale WebP (tinted in page), clothes 1024/shoes 512 JPG.
- Total assets/humans ≈ 9.7 MB (GLB 7.1, tex 2.6). One character ≈ 3.4 MB.
- tools/character_creator.html works: sliders, skin/eyes/hair/outfit/shoes pickers, randomise (?seed=N), save JSON,
  skeleton re-rest from boneDeltas, outfit-based body triangle hiding, relaxed-arm pose + idle, face/body views.
- Commit d19c9d7f = scripts checkpoint.

- Commit 0c394e68 = assets + creator. Verified via CDP: portrait/landscape, touch drag rotates, hair None, Save JSON
  (~540 B, also localStorage "heirframe.human"), 6-seed contact sheet docs/notes/humans_H1_contact.jpg, morph
  extremes (no joint tearing, feet stay on the floor).
- H1 COMPLETE.

## Known limits
- Morphs are additive deltas measured from a 0.5-everything base, so macro combos (female+heavy) are approximate.
- Clothes/hair follow morphs via per-asset keys (MPFB refit per state), small clipping at extremes; pant hems show a
  little of the shoe collar on some shoes; body under clothes is hidden per outfit by the `_hide` bitmask.
- Rest pose is MPFB A-pose; the page aims upper/lower arms down at load (procedural), no authored animations yet.
- Clothes tint multiplies the whole texture (multi-colour outfits tint together). Hair is greyscale + tint.

## NEXT (H2)
- Move creator logic into a module (js/actors/human.js): load body + items, applyState(json), rebind skeleton,
  hide mask, materials. Reuse it in the capsule room and a Linkday card (Sandbox only).
- Retarget or author a few clips (idle/walk/sit) for the 35-bone game_engine skeleton.
- Lazy-load per character (≈3.4 MB) and cache; consider a lower LOD (proxy female1605/male1591) for crowds.

## Rebuild commands
    blender -b --python tools/humans/textures.py     # after build_humans.py
    ~/.claude/bin/cdp start --port 9377 -- --use-angle=metal
    node tools/humans/shot.mjs <outdir> 9377 [basic|sheet|face|prep name w h "<js>"]
    cd gms/3d/heirframe && blender -b --python tools/humans/build_humans.py      # add `-- --quick` for a smoke test
