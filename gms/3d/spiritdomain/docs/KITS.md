# World kits

A dimension is two files with the same `kit` name: a pure layout and a render kit.

    js/world/kits/<kit>.js     meta + build(zone, R)      no three, no DOM
    js/render/kits/<kit>.js    look, models(), RUBBLE, paintTiles(atlas), paintGround(zone, KX, KZ)

Register the first in `LAYOUTS` (`js/world/generate.js`), the second in `KITS` (`js/render/kits/index.js`).

## Scale: everything is drawn in screen pixels
Camera pitch is a 3-4-5 triangle. 1 m = 16 px across, 9.6 px up a wall, 12.8 px along the ground. A wall segment is
2 m x 1 storey (10/3 m) = **one 32 x 32 tile, drawn 1:1**. Keep positions on the 2 x 2.5 m grid for buildings.
Street fronts always face +Z (the camera). Nothing scales the art: zooming out renders more texels instead.

## Layout: `build(zone, R)`
Push into `zone`; use only `R` for randomness (`R.range`, `R.pick`, `R.chance`).
- `zone.add({kind, x, y, z, rot, stage, burnt, variant, hp, solid, flammable, shape:{hx,hy,hz}})` adds a breakable and
  returns it with its `id` (= index in `zone.breakables`). `above` = ids it holds up.
- `zone.ground.rects {t,x0,z0,x1,z1,dir?}` painted in order; `zone.ground.decals {t,x,z,r|w,d|x0..}`.
- `zone.lights {x,z,r,color,i,f}`, `zone.fires {x,y,z,s}`, `zone.streets`, `zone.props`. `secrets` and `survivors` are
  empty arrays waiting for their lanes.
- `buildBuilding(zone, spec)` (`js/world/building.js`) does walls, floors, support links, ruin and clutter. Spec is
  documented there. `front` is one string per storey: `w` window `p` plain `s` shop `d` door `b` boarded `g` gap, `l` lancet (`${style}.lancet`, kits that define it).
  `bites` carve the ruin.

`meta`: `id, kit, name, size{w,d}, anchor{x,z}, edge{a,b,n}, radii[]` (metres; last one must exceed the edge).

## Render kit
- `look`: every colour and strength of the grade, inside and outside. Change this first; it is most of a zone's mood.
- `models()` returns `{kind: {mat, make(alt) -> Model|Voxels, alts?, useVariant?, noShadow?}}`. Boxes in pixels:
  `m.box(x, y, z, w, h, d, colour | {tile, top} | {c, topC} | {fit})`. A missing kind warns in the console and is skipped.
- You author only the intact model. Cracked is an overlay, broken is `chew()`, rubble is `heap()` in the `RUBBLE[mat]`
  palette, burnt is a shader state.
- `paintTiles(atlas)`: `atlas.add(name, w, h, (t) => ...)` with the `Surface` raster kit in `js/render/px.js`.
- `paintGround`: one texture for the district. Alpha 128 marks standing water.

## Changing things at run time (`__game.renderer`)
- `world.setStage(id, 0..3, {burnt, gone})`: 0 intact, 1 cracked, 2 broken, 3 rubble. Set `b.restY` before stage 3 if the
  piece landed lower than it started, or the heap floats at its old height. **This is look only**: remove the solid with
  `zone.collider.remove(b)` yourself.
- `world.setFlash(id, 0..1)`, `world.setPose(id, vec3, quat | null)` for falling pieces.
- `lights.add({x,z,r,color,i,flicker})` -> id, `lights.set`, `lights.remove`, `lights.flash({x,z,r,color,i,life})`.
  All lights are splats in one grid, so count is not a draw-call cost.
- `fx.burst({x,y,z,n,color,speed,up,size,life,grav})`, `fx.slash(x, z, yaw, combo)`.

## Characters (`js/render/chibi.js`)
One BatchedMesh for every actor. `actors.definePart(name, voxels, {pivot})`, `actors.spawn({rig, parts, scale})`,
`a.setPart(slot, name | null)`, `a.pose(state)`, `a.point(slot, x, y, z, out)`, `a.remove()`. Slots and state fields are listed at the top
of the file. **Triangles:** the hero costs about 3.7k, doubled by the shadow pass. 120 enemies only fit the 350k budget at
roughly 1,000 triangles each, so give them 4-6 coarse parts. Capacity defaults to 1,400 parts; raise it if 120 enemies need more.
