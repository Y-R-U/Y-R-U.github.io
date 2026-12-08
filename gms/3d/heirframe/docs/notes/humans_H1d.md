# HEIRFRAME H1d — quality tidy-up (notes)

Resume file. Update every ~20 min. Commit only own paths, prefix "HEIRFRAME H1d:", never push/rebase/stash.
Scratch: /private/tmp/claude-501/s/125481234388/scratchpad/h1d

## Plan (priority order) / checklist
- [x] 1 Liver tee: holes/patches (brown tee with cyan patches in humans_H1b_livers.jpg)
- [x] 2 Shorts crotch notch + jagged hems; underwear/boxer hems jagged
- [x] 3 Scarf reads as collar/flap, pokes through tees -> wrapped scarf w/ hanging ends
- [x] 4 Skirts/coat hems skinning (leg/pelvis blend), check walk/run/sit/dance
- [x] 5 Mouth: teeth (upper/lower) + tongue (MPFB CC0 proxies)
- [x] 6 Run flight phase
- [x] 7 Wave forearm leaning inward
- [x] 8 (optional) night blinds glow in js/world/windows.js
- [x] 9 (optional) two-tone hair hard hairline on wavy/curly
- [ ] regen sheets humans_H1b_livers.jpg, humans_H1b_lockins.jpg, humans_H1c_clips.jpg; sizes; final report

## Progress log
- 2026-12-08 start; read H1/H1b/H1c notes.
- Item 1 finding: the "brown tee" on Liver seed 6 is the under_singlet (Livers without a top get a singlet/bra);
  cyan patches = neck_scarf tail poking through. Real top_tee is OK-ish.
- garments.shell() REWRITTEN: marching-polygon clip of body faces against f>0 (crossing verts on edges, shared by
  edge key) => hems follow the exact f=0 contour, no saw-teeth. Optional `smooth=N` laplacian passes (can't sink more
  than 45% of the offset) bridge nipples/crotch. Thin strips must be wider than ~1 face (~3 cm) or they break.
- New f_singlet = tank top (U neck, curved armhole); bra cups = curved top edge; bikini = triangle cups + 2.2 cm
  halter. Shorts smooth=6. Test garments go to scratch h1d/gen (GONLY=...), previews via h1d/pv.sh.
- Scarf (3) rebuilt: two soft elliptical wraps from the neck hull section (|x|<.075) + two hanging ribbon ends that
  hang from the chest/bust peak (monotone drape). Tee gets smooth=4 (no nipple read-through).
- Skirts (4): build_humans.reskin_skirt() re-weights lofted verts below the waist join (SKIRT_ZJ table) to
  pelvis->thigh (by side, blended at centre) -> calf below the knee; blends to MPFB weights over 5 cm at the join.
- Mouth (5): garments.build_mouth() = MPFB CC0 teeth_base (decimated to ~780 tris) + tongue01 (~270), re-matched to
  helper-upper/lower-teeth + helper-tongue; kind "mouth" -> exported inside body.glb as meshes "teeth"/"tongue".
- Full build #1 started (no --reuse-garments), log h1d/build1.log.
- Item 8 DONE, commit 3fc5b2be (windows.js: `cool` flag; cool lit rooms' blinds -> dim blue-grey). A/B vs S14 a1 shots:
  h1d/win/ab_close.jpg.
- Item 7 wave: lowerarm_r bend -80 -> -66 (forearm now upright / slightly out). Item 6 run: clips.json gets
  per-frame `lift` (mm) for run (runLift(): 38% stance per step, sin^1.3 flight arc, 7.5 cm); page ground() adds
  liftAt(c) scaled by hip height (anim.tc = clip time).
- Item 9: hairgen.cap() edge-walk distance -> last 1.6 cm of the cap maps to atlas fade strip rows 384-393
  (textures.hair_atlas alpha ramp + per-column jitter). Needs hairgen regen + textures.py.
- Page: teeth/tongue materials (ivory / pink, no textures) by mesh name.
- GOTCHA: `until ! pgrep -f "Blender -b ..."` matches its own shell -> never ends. Wait on `kill -0 <pid>` instead.
- Build #1 (pid 28568) imported hairgen BEFORE the fade edit -> after it: regen hair into GEN (HONLY=...
  blender -b --python tools/humans/hairgen.py -- $GEN), textures.py, then build_humans -- --reuse-garments.
- Build #1 done (763 s): reskin counts gown_ward 812 / shift 578 / jacket 172 / coat 860 / mini 506 / midi 874.
  body.glb 1.94 -> 2.10 MB (+teeth 783 tris, tongue 268).
- In-browser check (h1d/skirt1.jpg): skirt centre verts with 50/50 thigh weights let the forward thigh punch through
  -> lr split sharpened to sstep(-.025,.025), leg share = s (full at hem). Underwear/tee z-fight -> tee off .018,
  singlet hem .92. Scarf ends pushed out (.04/.05) so open coats don't swallow them.
- Chain running: hairgen (fade) -> build --reuse-garments -> textures. Then: GONLY=neck_scarf,top_tee,
  under_singlet_* regen into GEN + build --reuse-garments again.
- Build #3 OK (reuse 131 s). skirt2.jpg: tee no longer z-fights underwear; skirt split sharpened again to
  sstep(-.008,.008); tee off .022 + skirt band top 1.005; page: polygonOffset bias for top/outer/neck layers.
- Teeth v1 bug: decimating the whole set welded upper to lower rows -> v_aa stretched them into white slabs.
  build_mouth now splits rows by nearest helper group and decimates each separately (703 tris). Teeth colour toned
  down (0xc9bea9, envMapIntensity .5).
- In-game singlet edges looked jagged = decimated body poking through near hems (Blender preview is clean):
  singlet off .008 -> .011, neck exclusion .6 -> .9. Shorts/boxers verified clean in browser (low1.jpg).
- Build #4 running (singlets regen + reuse build).
- Run (6) verified numerically (h1d/fy.mjs: min foot height per side over the cycle): stance .55 / H .055 ->
  each step has ~0.1 s with both feet 1.5-13 cm up (peak lift ~4-5 cm). First try (.38/.075) floated 50%.
- Build #4: skirt3.jpg — tee over skirt clean, skirt follows thighs in walk/run/dance, sits on the lap when seated
  (no ride-up). Small thigh slivers left -> skirt offsets .014 -> .02 (pending build).
- Teeth v2 showed fang-like canines: per-vertex nearest-row split put canine tips on the lower jaw. Now whole
  islands (one per tooth) are classified by centroid (also after decimation, row_of()); ratio .13. Build #5 running.
- Build #5: teeth DONE (923 tris; mouth45.jpg: upper + lower rows with a dark gap at v_aa, teeth show on "ee";
  tongue visible from the side). Hairline fade DONE (hair02.jpg: forehead edge thins into strands, no helmet line).
- Build #6 running (skirt off .02). Then: sheets (livers/lockins/clips), sizes, commit.
- Build #6 sheets (scratch livers2/lockins2/clips.jpg) look clean. Coat follows legs (coat1.jpg). Ward gown showed
  singlet hem poking at the hips in walk (gown below the join was already on the thighs) -> leg blend now starts
  5 cm below the join and ends 15 cm under the hip joint; sheer gowns get polygonOffset 1. Build #7 running.
- Sizes (h1d/size2.py over 20 random Livers + 20 Lock-ins; core = body.glb + eye/brow/lash/pore tex):
  HEAD: core 2.03, Liver avg 4.11 (3.60-4.99), Lock-in avg 3.49 (2.56-4.07) MB.
  build #7: core 2.21, Liver 4.32 (3.78-5.27), Lock-in 3.67 (2.74-4.24). body.glb +181 KB was mostly teeth/tongue
  morph keys -> MOUTH_KEYS whitelist (macros + visemes + jaw/chin/mouth/lips). Scarf 110 -> 197 KB.
- Build #8 running (mouth key whitelist).
- Build #8 (final): body.glb 2.11 MB (teeth 923 + tongue 268 tris; mouth key whitelist saved only 12 KB - most of
  the cost is teeth base+morphs ~137 KB). Sizes: core 2.20, Liver avg 4.31 (3.76-5.26), Lock-in avg 3.66 (2.73-4.22).
- Sheets regenerated from build #8 -> docs/notes/humans_H1b_livers.jpg, _lockins.jpg, humans_H1c_clips.jpg.

## Known issues (H1d)
- Livers were already over the ~4 MB budget on average (4.11) before H1d; now 4.31 (+~180 KB: teeth/tongue ~150 KB
  in body.glb, scarf +86 KB). Cheapest cuts if needed: teeth ratio .13 -> .08, scarf SIDES 10 -> 8.
- Skirts/gown hems split along the centre line between the legs (cloth webs rather than tears) in big strides.
- Coat shows a soft fold where the lofted skirt joins the body shell (~hips) at rest (pre-existing).
- Sheer gowns: tank-top straps can show beside the gown neckline (natural layering, not z-fight).
- Bra is a plain bralette shape; bikini halter strings are ~2.2 cm (thinner strips break the clipper).
- Commits: 3fc5b2be (blinds), 3b1c2c8b (pipeline+assets), df92d8bb (notes+sheets). H1d DONE.
