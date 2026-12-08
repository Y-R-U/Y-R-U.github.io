import * as THREE from 'three';

// S13 window life. Rooms behind glass are drawn in the fragment shader from world position: a per-cell hash picks a
// still state (dark / lit and empty / blinds / a picture / a TV), and hash(cell, period) schedules rare events (a
// robot walks through, the light goes on and the blinds come down, two at a table). No per-window geometry.
// Figures are robot frames, in metres, feet at the origin.
// World night 0..1, set by world.js applySky (one shared uniform object, so no recompile).
export const winNight = { value: 0 };
export const WINDOW_GLSL = /* glsl */`
uniform float uWinT, uWinNight;
float wh( vec2 p ) { vec3 p3 = fract( vec3( p.xyx ) * 0.1031 ); p3 += dot( p3, p3.yzx + 33.33 ); return fract( ( p3.x + p3.y ) * p3.z ); }
float wCap( vec2 p, vec2 a, vec2 b, float r ) { vec2 pa = p - a, ba = b - a; float h = clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 ); return length( pa - ba * h ) - r; }
// w: stride phase (radians, 0 = still); sit: 0 stand, 1 seated facing +x; arm: 0 down .. 1 hand at mouth (+x side)
float wFigure( vec2 p, float w, float sit, float arm ) {
  float hip = mix( 0.92, 0.5, sit );
  float sw = sin( w ) * 0.24, d;
  d = wCap( p, vec2( 0.0, hip + 0.06 ), vec2( 0.0, hip + 0.28 ), 0.12 );
  d = min( d, wCap( p, vec2( 0.0, hip + 0.36 ), vec2( 0.0, hip + 0.46 ), 0.2 ) );
  d = min( d, wCap( p, vec2( 0.0, hip + 0.66 ), vec2( 0.0, hip + 0.68 ), 0.04 ) );
  d = min( d, length( p - vec2( 0.02, hip + 0.78 ) ) - 0.12 );
  vec2 sh = vec2( 0.0, hip + 0.46 );
  d = min( d, wCap( p, sh, sh + mix( vec2( -sw * 0.8 + 0.04, -0.44 ), vec2( 0.18, 0.28 ), arm ), 0.055 ) );
  if ( sit > 0.5 ) {
    d = min( d, wCap( p, vec2( 0.0, hip ), vec2( 0.4, hip ), 0.08 ) );
    d = min( d, wCap( p, vec2( 0.4, hip ), vec2( 0.42, 0.04 ), 0.065 ) );
  } else {
    d = min( d, wCap( p, vec2( 0.0, hip ), vec2( sw, 0.05 ), 0.075 ) );
    d = min( d, wCap( p, vec2( 0.0, hip ), vec2( -sw, 0.05 ), 0.075 ) );
  }
  return d;
}
// coverage of a figure at feet f facing dir (+1/-1); vis returns the visor glint
float wFig( vec2 q, vec2 f, float dir, float w, float sit, float arm, float aa, inout float vis ) {
  vec2 p = ( q - f ) * vec2( dir, 1.0 );
  if ( abs( p.x ) > 0.7 || p.y < -0.1 || p.y > 2.0 ) return 0.0;
  vis = max( vis, 1.0 - smoothstep( 0.0, aa, wCap( p, vec2( 0.06, mix( 0.92, 0.5, sit ) + 0.8 ), vec2( 0.12, mix( 0.92, 0.5, sit ) + 0.8 ), 0.02 ) ) );
  return 1.0 - smoothstep( -aa * 0.5, aa * 0.5, wFigure( p, w, sit, arm ) );
}
vec3 wTvCol( float h ) { return 0.55 + 0.45 * cos( 6.2832 * ( h + vec3( 0.0, 0.33, 0.67 ) ) ); }
// One room. q: metres inside the window (x from its left edge, y from its sill), W x H window, fl: room floor y,
// st: 0 dark, 1 lit, 2 blinds, 3 picture, 4 TV. rate: chance a cell runs an event in a given period.
// Returns emissive; alb.rgb is the daylight albedo (blinds read pale by day), alb.a = 1 where blinds cover the glass.
vec3 wRoom( vec2 cell, vec2 q, float W, float H, float fl, float st, float rate, float aa, inout vec4 alb ) {
  float t = uWinT, n = uWinNight;
  float s1 = wh( cell + 1.7 ), s2 = wh( cell + 4.3 ), s3 = wh( cell + 8.9 );
  // night: most rooms go warm (lamps, not daylight-balanced panels) and a touch brighter
  float cool = step( mix( 0.55, 0.85, n ), s1 );
  vec3 tint = mix( vec3( 1.0, 0.74, 0.46 ), vec3( 0.72, 0.84, 1.0 ), cool ) * ( 0.75 + 0.4 * s2 );
  tint = mix( tint, tint * vec3( 1.12, 0.92, 0.7 ), n * 0.6 ) * ( 1.0 + 0.35 * n );
  float lit = step( 0.5, st ), blind = 0.0, blindLit = 1.0;
  if ( st > 1.5 && st < 2.5 ) { blind = 0.35 + 0.65 * s3; lit = step( 0.35, s2 ); }
  // events: one per cell per period at most, start offset per cell so they never sync
  const float P = 26.0;
  float tt = t + s1 * P, ep = floor( tt / P ), ph = fract( tt / P );
  float ev = step( wh( cell * 1.37 + ep * 7.13 ), rate ), ty = wh( cell + ep * 3.31 + 5.0 );
  float walk = 0.0, table = 0.0;
  if ( ev > 0.5 ) {
    if ( ty < 0.08 ) table = 1.0;
    else if ( ty < 0.62 && lit > 0.5 && blind < 0.7 ) walk = 1.0;
    else if ( lit < 0.5 ) {           // dark room: light on, blinds down, later light off and blinds back up
      lit = step( 0.1, ph ) * step( ph, 0.9 );
      blind = max( blind, 0.85 * smoothstep( 0.3, 0.45, ph ) * ( 1.0 - smoothstep( 0.92, 1.0, ph ) ) );
    } else if ( blind > 0.0 ) {       // blinds go up for a while
      blind *= 1.0 - smoothstep( 0.15, 0.3, ph ) * ( 1.0 - smoothstep( 0.8, 0.95, ph ) );
    } else {                          // lit room: blinds come down, light off, back on, blinds up
      blind = 0.9 * smoothstep( 0.1, 0.25, ph ) * ( 1.0 - smoothstep( 0.85, 0.97, ph ) );
      lit = 1.0 - step( 0.35, ph ) * step( ph, 0.7 );
    }
  }
  if ( table > 0.5 ) { lit = step( 0.05, ph ) * step( ph, 0.95 ); blind = min( blind, 0.25 ); }
  // the lit room: back wall brightening toward the ceiling light, a desk line, the odd monitor
  float y = q.y - fl;
  vec3 room = tint * ( 0.16 + 0.55 * smoothstep( 0.6, 2.8, y ) + 0.9 * smoothstep( 2.55, 2.7, y ) * smoothstep( 2.85, 2.72, y ) );
  float desk = step( 0.45, s3 ) * step( y, 0.74 ) * step( 0.0, y );
  room *= 1.0 - 0.6 * desk;
  float mon = step( 0.86, s3 ) * step( abs( q.x - W * ( 0.3 + 0.4 * s2 ) ), 0.18 ) * step( 0.8, y ) * step( y, 1.04 );
  room = mix( room, vec3( 0.2, 0.35, 0.6 ) * 0.5, mon );
  if ( st > 2.5 && st < 3.5 ) {      // a picture on the back wall
    vec2 c = vec2( W * ( 0.4 + 0.2 * s2 ), fl + 1.65 ), hs = vec2( 0.5 + 0.25 * s3, 0.34 );
    vec2 d = abs( q - c ) - hs;
    float fr = step( max( d.x, d.y ), 0.0 ), inner = step( max( d.x, d.y ), -0.06 );
    vec3 art = mix( wTvCol( s1 * 3.1 ), wTvCol( s2 * 5.7 + 0.4 ), step( ( q.x - c.x ) * 0.6 + ( q.y - c.y ) * ( s3 - 0.5 ) * 4.0, 0.0 ) );
    art = mix( art, vec3( 0.9, 0.85, 0.75 ), 0.35 ) * room * 1.3;
    room = mix( room, mix( tint * vec3( 0.35, 0.25, 0.12 ), art, inner ), fr );
  }
  vec3 em = room * lit;
  if ( st > 3.5 ) {                  // TV / screen wall: changing colours, flicker, the room lit by it
    float big = step( 0.75, s3 );
    vec2 c = vec2( W * ( 0.35 + 0.3 * s2 ), fl + mix( 1.2, 1.4, big ) ), hs = mix( vec2( 0.36, 0.21 ), vec2( 0.95, 0.5 ), big );
    vec2 r = ( q - c ) / hs;
    vec2 d = abs( q - c ) - hs;
    float on = step( max( d.x, d.y ), 0.0 );
    vec2 tile = floor( r * mix( 0.5, 1.0, big ) + 1.0 );
    float bez = big * ( 1.0 - step( 0.04, min( abs( r.x ), abs( r.y ) ) ) );
    float tvr = 0.35 + 0.5 * s2, k = floor( t * tvr + s1 * 9.0 + dot( tile, vec2( 1.7, 3.1 ) ) * big );
    vec3 a = wTvCol( wh( cell + k * 0.7 ) ), b = wTvCol( wh( cell + k * 0.7 + 3.3 ) );
    vec3 tv = mix( a, b, smoothstep( -0.6, 0.6, r.y + 0.4 * sin( r.x * 3.0 + k ) ) ) * ( 0.85 + 0.15 * sin( t * 23.0 + s3 * 40.0 ) * sin( t * 7.0 ) );
    tv *= 0.55 * ( 1.0 - 0.85 * bez );
    vec3 glow = wTvCol( wh( cell + floor( t * tvr + s1 * 9.0 ) * 0.7 ) );
    em = mix( room * 0.3 * lit + glow * 0.035 * ( 1.0 + smoothstep( 1.2, 0.0, abs( q.x - c.x ) ) ), tv, on );
  }
  // figures: dark against the lit room, a cyan visor glint
  float fig = 0.0, vis = 0.0;
  if ( walk > 0.5 ) {
    float dir = wh( cell + ep ) < 0.5 ? 1.0 : -1.0, dur = ( W + 1.6 ) / 1.15 / P, a = 0.2 + 0.5 * wh( cell + ep * 1.9 );
    float k = ( ph - a ) / dur;
    if ( k > 0.0 && k < 1.0 ) {
      float x = mix( -0.8, W + 0.8, dir > 0.0 ? k : 1.0 - k );
      fig = wFig( q, vec2( x, fl + 0.25 ), dir, x * 4.2, 0.0, 0.0, aa, vis );
    }
  }
  if ( table > 0.5 && lit > 0.5 ) {
    float cx = W * 0.5, gA = step( 0.6, wh( vec2( floor( t * 0.4 ), cell.x ) ) ), gB = step( 0.7, wh( vec2( floor( t * 0.33 + 0.5 ), cell.y ) ) );
    float tb = step( abs( q.x - cx ), 0.42 ) * step( abs( q.y - fl - 0.74 ), 0.03 ) + step( abs( q.x - cx ), 0.04 ) * step( q.y - fl, 0.74 );
    fig = max( fig, min( 1.0, tb ) );
    fig = max( fig, wFig( q, vec2( cx - 0.78, fl + sin( t * 1.7 + s1 * 9.0 ) * 0.012 ), 1.0, 0.0, 1.0, gA * ( 0.6 + 0.4 * sin( t * 3.0 ) ), aa, vis ) );
    fig = max( fig, wFig( q, vec2( cx + 0.78, fl + sin( t * 1.3 + s2 * 9.0 ) * 0.012 ), -1.0, 0.0, 1.0, gB, aa, vis ) );
  }
  em *= 1.0 - 0.92 * fig;
  em += vec3( 0.3, 0.85, 1.0 ) * vis * fig * 1.4;
  // blinds pulled down from the top: pale slats, light leaking between them when the room is lit
  float cover = step( H - blind * H, q.y ) * step( 0.01, blind );
  if ( cover > 0.5 ) {
    float sl = fract( q.y / 0.085 ), gap = smoothstep( 0.72, 0.86, sl ) * ( 1.0 - smoothstep( 0.9, 1.0, sl ) );
    float tilt = 0.25 + 0.6 * s3;
    // at night a lit room turns its blinds into a warm glowing screen; unlit blinds go dark instead of moonlit-pale
    // (cool daylight-panel rooms keep a dim blue-grey glow; warming them read as near-white)
    vec3 glowB = room * mix( vec3( 1.05, 0.82, 0.55 ) * ( 0.55 + 0.25 * ( 1.0 - gap ) ), vec3( 0.5, 0.6, 0.78 ) * ( 0.36 + 0.14 * ( 1.0 - gap ) ), cool );
    em = mix( room * ( 0.22 + gap * tilt * 0.9 ), glowB + room * gap * tilt * 0.6, n ) * lit * blindLit;
    alb = vec4( mix( vec3( 0.55, 0.53, 0.5 ), vec3( 0.25 ), gap * 0.6 ) * mix( 1.0, 0.18, n ), 1.0 );
  }
  return em;
}
// Shoppers over a shop interior: m = (metres along the frontage, metres within the 5.6 m tile). Most browse in place
// (sway, shuffle, the odd bob); one in two tiles has someone walking the length of the shop.
#ifndef WALK_RATE
#define WALK_RATE 0.07
#endif
// fl: storey index, so each floor gets its own shoppers and its own (rare) walkers.
float wShoppers( vec2 m, float fl, float aa, inout float vis ) {
  if ( m.y < 0.2 || m.y > 2.5 ) return 0.0;
  float t = uWinT, cv = 0.0, c0 = floor( m.x / 1.3 ), fk = fl * 17.13;
  for ( int i = -1; i <= 1; i++ ) {
    float c = c0 + float( i ), h = wh( vec2( c, 3.7 + fk ) );
    if ( h > 0.3 ) continue;
    float h2 = wh( vec2( c, 9.1 + fk ) ), h3 = wh( vec2( c, 17.3 + fk ) );
    float x = ( c + 0.5 ) * 1.3 + ( h2 - 0.5 ) * 0.4 + sin( t * ( 0.12 + 0.2 * h3 ) + h * 40.0 ) * 0.35;
    float sc = 0.78 + 0.3 * h3;
    float bob = max( 0.0, sin( t * 2.2 + h * 30.0 ) ) * 0.03 * step( 0.7, h2 );
    vec2 q = ( m - vec2( x, 0.42 + bob ) ) / sc;
    float dir = h2 < 0.5 ? 1.0 : -1.0;
    cv = max( cv, wFig( q, vec2( 0.0 ), dir, sin( t * 0.9 + h * 7.0 ) * 0.35, 0.0, step( 0.85, h3 ) * ( 0.5 + 0.5 * sin( t * 0.7 + h ) ), aa / sc, vis ) );
  }
  // Rare walkers: each 14 m stretch of each storey rolls once per 24 s period (offset per stretch and storey) and
  // runs an event about one period in fourteen: roughly one walker per 28 m of storey every 3 minutes. Walkers start and end well beyond the
  // stretch so they come in from behind the wall/mullions instead of appearing; a short fade covers any edge.
  float P = 24.0, tile0 = floor( m.x / 14.0 );
  for ( int k = -1; k <= 1; k++ ) {
    float tile = tile0 + float( k );
    float off = wh( vec2( tile, fk + 41.0 ) ) * P;
    float slot = floor( ( t + off ) / P ), lt = t + off - slot * P;
    float e = wh( vec2( tile * 3.1 + slot * 0.731, fk + 59.0 ) );
    if ( e > WALK_RATE ) continue;
    float r1 = wh( vec2( slot, tile + fk ) ), r2 = wh( vec2( slot + 5.0, tile - fk ) );
    float dir = r1 < 0.5 ? 1.0 : -1.0, sp = 1.0 + 0.4 * r2, d = dir, arm = 0.0;
    float x0 = tile * 14.0 + ( dir > 0.0 ? -2.5 : 16.5 ), x, life;
    if ( e < WALK_RATE * 0.6 ) {
      // straight through, from one room to the next
      float s = lt * sp; if ( s > 19.0 ) continue;
      x = x0 + dir * s; life = min( lt, ( 19.0 - s ) / sp );
    } else {
      // walks in, stops a few seconds (lifts an arm now and then), walks back out
      float din = 4.5 + 6.0 * r2, tin = din / sp, tst = 2.5 + 3.0 * r1;
      if ( lt < tin ) { x = x0 + dir * lt * sp; life = lt; }
      else if ( lt < tin + tst ) { x = x0 + dir * din; life = 9.0; arm = step( 0.5, r2 ) * smoothstep( 0.6, 1.2, lt - tin ) * smoothstep( 0.0, 0.6, tin + tst - 0.4 - lt ); }
      else { float o = ( lt - tin - tst ) * sp; if ( o > din ) continue; x = x0 + dir * ( din - o ); d = -dir; life = ( din - o ) / sp; }
    }
    float walk = ( arm > 0.0 || life == 9.0 ) ? 0.0 : x * 4.4;
    vec2 q = ( m - vec2( x, 0.6 ) ) / 0.85;
    cv = max( cv, 0.85 * smoothstep( 0.0, 0.5, life ) * wFig( q, vec2( 0.0 ), d, walk, 0.0, arm, aa / 0.85, vis ) );
  }
  return cv;
}`;

// Upper-floor office windows on stone tiers (the strips tiered() lays along each storey). cellW: bay width in metres;
// H: strip height (uv.y spans it). rate: event chance per cell per period.
export function officeMaterial(time, { cellW = 3.2, H = 1.6, rate = 0.03 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 1.5, vertexColors: true, roughness: 0.35, metalness: 0.2, envMapIntensity: 1.1 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWinT = time; sh.uniforms.uWinNight = winNight;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWinUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWinUv = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vWinUv;
${WINDOW_GLSL}`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_FOG
{
  vec3 an = abs( inverseTransformDirection( normalize( vNormal ), viewMatrix ) );
  float u = an.x > an.z ? vFogWorldPos.z : vFogWorldPos.x;
  float H = ${H.toFixed(2)}, W = ${cellW.toFixed(2)};
  float qy = vWinUv.y * H, base = vFogWorldPos.y - qy;
  vec2 cell = vec2( floor( u / W ), floor( base * 2.0 + 0.5 ) );
  vec2 q = vec2( fract( u / W ) * W, qy );
  float aa = max( fwidth( u ), 0.004 ) * 1.5;
  float s = wh( cell );
  // at night about 30% more bays are occupied: the dark band shrinks, the rest keep their order
  float d0 = mix( 0.5, 0.3, uWinNight ), sn = 0.5 + ( s - d0 ) * 0.5 / ( 1.0 - d0 );
  float st = s < d0 ? 0.0 : sn < 0.7 ? 1.0 : sn < 0.87 ? 2.0 : sn < 0.94 ? 3.0 : 4.0;
  vec4 alb = vec4( 0.02, 0.022, 0.025, 0.0 );
  vec3 em = wRoom( cell, q, W, H, -0.45, st, ${rate.toFixed(4)}, aa, alb );
  float frame = max( 1.0 - smoothstep( 0.04, 0.07, min( q.x, W - q.x ) ), step( an.y, 0.5 ) < 0.5 ? 1.0 : 0.0 );
  diffuseColor.rgb = mix( alb.rgb, vec3( 0.06, 0.065, 0.07 ), frame );
  // bare glass mirrors the sky (less where a lit room shows through); blinds and frames don't
  float glass = ( 1.0 - alb.a ) * ( 1.0 - frame ) * ( 1.0 - 0.75 * clamp( dot( em, vec3( 1.0 ) ), 0.0, 1.0 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.3, 0.36, 0.44 ), vec3( 0.04, 0.05, 0.07 ), uWinNight ), glass );
  metalnessFactor = mix( 0.0, 0.9, glass );
  roughnessFactor = mix( 0.7, 0.08, glass );
  totalEmissiveRadiance *= em * ( 1.0 - frame );
}
#endif`);
  };
  m.customProgramCacheKey = () => 'office' + cellW + H + rate;
  return m;
}
