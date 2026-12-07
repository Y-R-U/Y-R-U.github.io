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

## IN PROGRESS
- Size: (a) body decimation to ≤20k tris via barycentric re-projection, (b) own GLB repack (int16 morph deltas,
  KHR_mesh_quantization), (c) drop noise keys.

## NEXT
- textures (sips → 1k JPG / cwebp), manifest humans.json, creator page, CDP screenshots, credits note, commit.

## Rebuild commands
    cd gms/3d/heirframe && blender -b --python tools/humans/build_humans.py      # add `-- --quick` for a smoke test
