# HEIRFRAME H1b — Lock-ins vs Livers (notes)

Resume file. Update every ~20 min.

## Plan (priority order)
- [ ] (a) archetype generator Lock-in/Liver/Any; new MPFB targets via refit pipeline; ?seed=N&type=
- [ ] (b) gowns (2 variants, tunable translucency) + underwear sets (briefs+bra, boxers+singlet, bikini)
- [ ] (c) haircuts: mohawk, wavy, curly, afro, buzz, bun, dreads/braids, pixie, messy + two-tone/neon
- [ ] (d) realism experiments w/ before/after in scratchpad
- [ ] (e) Liver layered clothing: jackets, coats, scarves, hats, boots, accessories
- [ ] contact sheets docs/notes/humans_H1b_lockins.jpg / _livers.jpg; creator shots portrait+landscape

## Progress log
- started 2026-12-07; reading H1 notes.

## Design (decided)
- New CC0 garments authored by tools/humans/garments.py from the MPFB base body: region fn f(p,w)>0 on body faces,
  boundary verts snapped to the f=0 iso line (clean hems), offset along normals; gown lower half = lofted rings
  under a convex-hull "hang" envelope. Each garment -> .mhclo/.obj via ClothesService.create_mhclo_from_clothes_matching
  (one vgroup per vert: "body" or "helper-skirt"), then loaded by build_humans.py like any MPFB asset => refit/morph keys.
- Landmarks (base body, Blender coords, front=-Y): crotch z .776, pelvis .89, spine3 1.004, nipple (0,-.158,1.197),
  neck 1.407, clavicle z1.337, shoulder (.168,1.342), elbow (.313,1.167). scale_factor 0.1.
- Body helpers available: helper-skirt (z .09-1.0), helper-tights (whole body, ~7mm off skin).
- Slots in page: under (always on), outfit (gown/MPFB/none), shoes; later outer/neck/head/acc for Livers.
- [x] garments.py written: 6 underwear sets (bra+briefs, bikini, singlet+boxers, singlet+briefs, boxers, briefs) +
      2 gowns (gown_ward: short sleeve, knee, open back, print; gown_shift: sleeveless, mid-thigh, plain). Blender
      preview renders in scratchpad h1b/pv/*.png (preview.py + pv.sh there). Generation ~25 s per garment (mhclo matching).
- [x] build_humans.py: garments integrated (kind "under" / gown as "outfit"), new states firm_lo/hi + FACE eye_bags,
      cheek_hollow + BODYX belly,butt,breast_lift,double_chin,pecs,vshape,waist,hips. `--reuse-garments` skips regen
      (cache in $TMPDIR/heirframe_garments). textures.py: procedural fabric_knit/gown_ward/gown_shift JPGs.
- Eye-bag UV centres (gltf v flipped): L (0.854,0.475) R (0.854,0.559); face UV is rotated (v = across face).
- NEXT: page — archetype chips + seed/type URL, Clothes tab (under/outfit/sheer), pallor + under-eye shader, posture,
  hair two-tone modes. Then contact sheets, commit #1.
- [x] (a)+(b) page done: Type row (Any/Lock-in/Liver) + Randomise respects it; ?seed=N&type=lockin|liver; Clothes tab
      (underwear always on, outfit None/gowns/MPFB, see-through slider for gowns, Barefoot); skin pallor + eye-shadow
      (UV ellipses) sliders; posture slider (bendWorld in idle); hair two-tone modes solid/tips/roots/split + neon.
      Underwear hidden + not loaded when an MPFB outfit `covers`. Sizes: under 88-453 KB, gowns 372/457 KB, body 1.88 MB.
- Commit #1 = (a)+(b).
- NEXT (c): tools/humans/hairgen.py written (not yet run): 8 procedural styles as strand cards + scalp cap + shared atlas
  tex/hair_gen.webp (atlas gen still to add to textures.py). Also add MPFB bob01, braid01, short01, short03.
- (c) hairgen.py tuned via Blender previews (h1b/pv/hairs.png): `sweep()` start dir keeps fringe off the face, gravity
  term 0.3+0.7t. Styles: mohawk, wavy, curly, pixie, messy, bun, dreads (tubes), undercut + MPFB short01/short03/bob01/
  braid01. Shared atlas tex/hair_gen.webp from textures.py hair_atlas() (strands rows 0-383 root at top; cap tile bottom,
  CAP_V=(0.02,0.23) in Blender UV). build_humans builds garments+hairs into $TMPDIR/heirframe_garments (prefix decides kind).
- (c) first page renders: hair GLBs were 1-3 MB -> cut card counts/segments, wider cards, pack drop 1.2 mm for hair
  => 266-720 KB each. Fixed cap UV (bmesh from_mesh invalidated the uv layer handle => cap had alpha 0).
  Hair sheet: h1b/hs/hairsheet.jpg (exp.mjs renders any query+prep js).
- (d) prepared: ?tm=aces|agx|neutral, ?pores=1 (tex/skin_pores.jpg tiled normal map), ?eyes=1 (limbal ring, wet spec),
  ?sheen=1 (Kajiya-Kay style hair highlight). Defaults in FX object at top of the creator script.
- (e) garments.py build_outer(): outer_jacket / outer_coat (= build_gown with opening="front", sleeve 1.6, off .026/.03),
  neck_scarf, head_beanie, face_shades (frames + dark lenses, UV u<.5 frame / u>.5 lens). Gotcha fixed: lower boundary of
  the shell rises by off*normal.z at the lower back -> snap boundary verts within 0.6*off of zj before picking the ring.
  build_humans: + MPFB female_casualsuit02, male_casualsuit01/03/04/05/06, shoes02/04/05, fedora01/_cocked (kind head).
  Page: SLOTS += outer/neck/head/face (LAYERS chips in Clothes tab), Liver randomiser layers them; hat => short hair.
  textures.py: fabric_canvas, fabric_wool, shades.jpg. Pipeline: hairgen/garments standalone into GEN (path in
  h1b/GEN.txt) then `build_humans.py -- --reuse-garments`, then textures.py.
