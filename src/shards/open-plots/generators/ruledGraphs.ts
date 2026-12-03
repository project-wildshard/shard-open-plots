// RM5 (night-market-remaster): the open plots' ruled materials in TSL (Nine's ruled-kit method: patterns drawn
// analytically from metres, no texture), compiled to graph IR by the SDK's graph():
//   pavingGraph     the paving: flagstones, joints, per-stone shade, wear (world metres)
//   kitGraph        the kit: plain / roof tile / timber / plaster / awning stripe / stone / banner by the face's trim band
//                   (data/trim.json)
//   kitPlanksGraph  the kit with its ground ruled as boardwalk planks (Lantern Bayou, OB2)
//   landmarkGraph   the landmark: its texture, gold trim glowing, its foot uplit; and its Dusk, Noon and Crimson lights
import { abs, add, and, div, dot, equal, floor, fract, fwidth, greaterThan, lessThan, max, min, mix, mod, mul, normalWorld, oneMinus, positionWorld, saturate, select, sin, smoothstep, sub, time, uv, vec2, vec3 } from 'three/tsl';
import type { AuthorGraph } from '@wildshard/sdk/bake/materialGraph';
import { graph, graphInputs, namedMeshMap, noise, param } from '@wildshard/sdk/materials';
import trim from '../data/trim.json' with { type: 'json' };

type Scalar = ReturnType<typeof floor>;
type Size = Scalar | number;
const FLAG = trim.flagstone, BAND = trim.band;

/** Flagstones in a running bond in world metres: rows across z, every other row shifted half a flag along x. Returns the
 *  flag's shade (a hash of its cell, worn in broad patches) and its joint (1 on a joint, antialiased; it fades as it
 *  shrinks under a pixel, so no moire from the air). */
function flagstones(flag: Size, row: Size, joint: Size, spread: Size, wear?: Scalar): { readonly shade: Scalar; readonly line: Scalar } {
  const x = positionWorld.x, z = positionWorld.z;
  const zr = z.div(row), ri = floor(zr), v = fract(zr);
  const shift = mod(ri, 2).mul(0.5);
  const xr = x.div(flag).add(shift), ci = floor(xr), u = fract(xr);
  const du = min(u, oneMinus(u)).mul(flag), dv = min(v, oneMinus(v)).mul(row);
  const d = min(du, dv);
  const aa = max(fwidth(d), 0.0001);
  const line = oneMinus(smoothstep(sub(joint, aa), add(joint, aa), d)).mul(saturate(div(joint, aa)));
  const h = fract(sin(ci.mul(12.9898).add(ri.mul(78.233))).mul(43758.5453));
  const tint = sub(1, mul(spread, 0.5)).add(h.mul(spread));
  if (wear === undefined) return { shade: tint, line };
  return { shade: tint.sub(saturate(noise(positionWorld.xz.mul(0.27))).mul(wear)), line };
}

/** The ring floor (the terrain node): the flagstones as params over its vertex colour. */
function paving(): AuthorGraph {
  const flag = param('flag', { type: 'float', value: FLAG.flag, min: 0.5, max: 20 });
  const row = param('row', { type: 'float', value: FLAG.row, min: 0.5, max: 20 });
  const joint = param('joint', { type: 'float', value: FLAG.joint, min: 0, max: 1 });
  const jointShade = param('jointShade', { type: 'float', value: FLAG.jointShade, min: 0, max: 1 });
  const spread = param('spread', { type: 'float', value: FLAG.spread, min: 0, max: 1 });
  const wear = param('wear', { type: 'float', value: FLAG.wear, min: 0, max: 1 });
  const roughness = param('roughness', { type: 'float', value: 0.86, min: 0, max: 1 });
  const { shade, line } = flagstones(flag, row, joint, spread, wear);
  const vc = graphInputs.vertexColour;
  const colour = mix(vc.mul(shade), vc.mul(jointShade), line);
  return graph({ model: 'standard', doubleSided: false, surface: { colour, roughness: mix(roughness, roughness.add(0.08), line), metalness: 0 } });
}

/** 1 on a joint of half-width w (m) at distance d, antialiased (the kit's small patterns are seen near: no fade, which
 *  keeps the graph inside the 160-node author budget). */
function ruledLine(d: Scalar, w: number): Scalar {
  const aa = max(fwidth(d), 0.0001);
  return oneMinus(smoothstep(sub(w, aa), add(w, aa), d));
}
/** Distance (m) to the nearest cell border of a fract coordinate f over a cell `size` m. */
function cellEdge(f: Scalar, size: number): Scalar { return min(f, oneMinus(f)).mul(size); }
function hash2(a: Scalar, b: Scalar): Scalar { return fract(sin(a.mul(12.9898).add(b.mul(78.233))).mul(43758.5453)); }

/** `ground` (data/trim.json `flagstone`'s keys) rules the ground-level faces; the planks twin passes boards. */
function kit(ground: { readonly flag: number; readonly row: number; readonly joint: number; readonly spread: number; readonly jointShade: number } = FLAG): AuthorGraph {
  const uvs = uv(), ur = uvs.x, v = uvs.y;
  const band = floor(ur.div(BAND)), u = ur.sub(band.mul(BAND));
  // 1 roof tile: rows of 0.3 m down the slope, 0.24 m rounded tiles staggered per row, a dark lip under each row
  const rv = v.div(0.3), rri = floor(rv), rfv = fract(rv);
  const rfu = fract(u.div(0.24).add(mod(rri, 2).mul(0.5)));
  const rsh = sin(rfu.mul(3.14159265)).mul(0.34).add(0.7);
  const roof = rsh.mul(mix(1, 0.55, ruledLine(rfv.mul(0.3), 0.03)));
  // 2 timber: 0.2 m planks across v, a grain along u, each plank its own shade, dark gaps
  const tl = ruledLine(cellEdge(fract(v.div(0.2)), 0.2), 0.01);
  const tn = saturate(noise(vec2(u.mul(0.7), v.mul(14))));
  const timber = tn.mul(0.2).add(0.8).mul(mix(1, 0.5, tl));
  // 3 plaster draws plain (its band is kept for the models; a mottle did not read and cost the budget)
  // 5 stone: 0.45 m courses of 0.8 m blocks in a running bond, dark joints, each block its own shade
  const sv = v.div(0.45), sri = floor(sv), sfv = fract(sv);
  const su = u.div(0.8).add(mod(sri, 2).mul(0.5)), sci = floor(su), sfu = fract(su);
  const sl = ruledLine(min(cellEdge(sfu, 0.8), cellEdge(sfv, 0.45)), 0.02);
  const stone = hash2(sci, sri).mul(0.14).add(0.86).mul(mix(1, 0.55, sl));
  // the shade for the face's band (0 plain, 4 the awning's stripes below)
  const B = trim.trims;
  const shade = select(equal(band, B.roofTile.band), roof, select(equal(band, B.timber.band), timber, select(equal(band, B.stone.band), stone, 1)));
  const vc = graphInputs.vertexColour, lit = vc.mul(shade);
  // 4 awning: 0.32 m stripes along u, alternately the face colour and a warm cream
  const al = ruledLine(abs(fract(u.div(0.32)).sub(0.5)).mul(0.32), 0.08);
  const awning = mix(vc, param('cream', { type: 'colour', value: [0.93, 0.86, 0.72] }), al.mul(0.8));
  // the paving: every up-facing kit face at ground level (below `FLAG.under` m: the lanes, plaza, forecourt and court
  // floors; the lawns stand higher), ruled in world metres. No UV: a tile's bytes are raw, and its byte caps hold
  const f = flagstones(ground.flag, ground.row, ground.joint, ground.spread);
  const flagstone = mix(vc.mul(f.shade), vc.mul(ground.jointShade), f.line);
  const isGround = and(greaterThan(normalWorld.y, 0.99), lessThan(positionWorld.y, FLAG.under));
  const colour = select(equal(band, B.awningStripe.band), awning, select(isGround, flagstone, lit));
  // 6 banner (RM10.4): the cloth draws plain and sways in the evening breeze, every banner together (one gust), every
  // vertex of it the same small offset across both world axes; the other bands stay put. The vertex stage reads the raw u
  // (band 6 is the only band at or past 6 x 32 m), so no band arithmetic runs twice and the kit stays at 160 nodes
  const sway = B.banner.sway;
  const offset = select(greaterThan(ur, B.banner.band * BAND - 0.5), sin(time), 0).mul(vec3(sway, 0, sway));
  return graph({ model: 'standard', doubleSided: false, vertex: { offset },
    surface: { colour, roughness: param('roughness', { type: 'float', value: 0.9, min: 0, max: 1 }), metalness: 0 } });
}

interface LandmarkLight { trim?: number; ambient?: number[]; skyFill?: number[]; sunGain?: number; sunColour?: number[]; uplight?: number[]; uplightHeight?: number }

/** RM6.4: the landmark (the gate) in its own texture, shaded by the sun and a warm dusk fill, its gold trim glowing and its
 *  foot warmed by its light pools. Unlit, so the static world transport binds its colour map (meshMap colourOrVertex). */
function landmark(light: LandmarkLight = {}, crimson?: { readonly tint: number[]; readonly edge: number }): AuthorGraph {
  const trimGlow = param('trim', { type: 'float', value: light.trim ?? 1.6, min: 0, max: 16 });
  const ambient = param('ambient', { type: 'colour', value: light.ambient ?? [0.75, 0.54, 0.51] });
  // D111: the key's lavender ambient sky (x 4.2: the gate's texture is dark; calibrated on the D1 / D2 aerials against
  // their targets) on the faces that look up, the warm fill above on those that look down, so the navy roof reads royal
  // blue and the pillars red from the plaza and the aerials
  const skyFill = param('skyFill', { type: 'colour', value: light.skyFill ?? [2.77, 2.6, 3.61] });
  const sunGain = param('sunGain', { type: 'float', value: light.sunGain ?? 0.8, min: 0, max: 8 });
  // the plot's fixed dusk sun (look.day azimuth 71, low; its key's sun colour x intensity 1.5)
  const sunDirection = param('sunDirection', { type: 'vec3', value: [-0.913, 0.259, 0.314] });
  const sunColour = param('sunColour', { type: 'colour', value: light.sunColour ?? [1.5, 1.23, 1.02] });
  const uplight = param('uplight', { type: 'colour', value: light.uplight ?? [0.55, 0.22, 0.08] });
  const uplightHeight = param('uplightHeight', { type: 'float', value: light.uplightHeight ?? 9, min: 0.1, max: 100 });
  const rgb = namedMeshMap('colourOrVertex').xyz;
  // the sun on the face and the dusk fill (the plot's fixed dusk: its key's ambient), sky above and warm below
  const ndl = saturate(dot(normalWorld, sunDirection));
  const fill = mix(ambient, skyFill, normalWorld.y.mul(0.5).add(0.5));
  const lit = rgb.mul(fill.add(sunColour.mul(ndl).mul(sunGain)));
  // gold: red and green high, blue low (the red pillars have no green, the navy roof is blue)
  const r = rgb.x, g = rgb.y, b = rgb.z;
  const gold = saturate(min(r, g).sub(b).sub(0.12).mul(5));
  const glow = rgb.mul(gold).mul(trimGlow);
  // the pools' light on the gate's foot, fading up its pillars
  const up = oneMinus(smoothstep(0, uplightHeight, positionWorld.y));
  const e = glow.add(uplight.mul(up).mul(rgb));
  if (crimson === undefined) return graph({ model: 'unlit', doubleSided: false, surface: { colour: lit.add(e) } });
  // OB10: the reds (red over 2.2x its green and blue, ramped by `crimsonEdge`) take the `crimson` tint over their light, so
  // the dusk fill that turns the gate's red coral leaves it crimson; the white plinths, the navy roof and the gold keep
  // their light
  const tint = param('crimson', { type: 'colour', value: crimson.tint });
  const edge = param('crimsonEdge', { type: 'float', value: crimson.edge, min: 0, max: 200 });
  const red = saturate(r.sub(max(g, b).mul(2.2)).mul(edge));
  return graph({ model: 'unlit', doubleSided: false, surface: { colour: mix(lit, lit.mul(tint), red).add(e) } });
}

export const pavingGraph: AuthorGraph = paving();
export const kitGraph: AuthorGraph = kit();
/** OB2 Lantern Bayou: its boardwalk in 4 x 0.3 m planks (rows across z, ends staggered, each board its own shade, dark
 *  gaps) where the kit rules flagstones. */
export const kitPlanksGraph: AuthorGraph = kit({ flag: 4, row: 0.3, joint: 0.012, spread: 0.36, jointShade: 0.6 });
export const landmarkGraph: AuthorGraph = landmark();
/** OB2 Lantern Bayou: its cypress under a neutral teal dusk fill (~1.1x, a softer sun, a warm lantern uplight under the
 *  crown) where the gate's warm lilac fill (x 2.8-3.6) would turn bark lilac and moss white. */
export const landmarkDuskGraph: AuthorGraph = landmark({ trim: 0.4, ambient: [0.46, 0.56, 0.56], skyFill: [0.95, 1.12, 1.16], sunGain: 0.55,
  sunColour: [1.2, 1, 0.82], uplight: [0.95, 0.58, 0.26], uplightHeight: 16 });
/** OB5 Coral Drift: its arch under a bright noon fill (a pale neutral sky fill ~1.4x, a strong warm sun, no uplight and
 *  no gold glow: the coral's peach is not trim). */
export const landmarkNoonGraph: AuthorGraph = landmark({ trim: 0, ambient: [0.8, 0.8, 0.86], skyFill: [1.35, 1.4, 1.5], sunGain: 0.85,
  sunColour: [1.3, 1.22, 1.1], uplight: [0, 0, 0], uplightHeight: 16 });
/** OB10 Night Market: its gate under the shared dusk light, its reds deepened to round 49's crimson (the lilac fill alone
 *  draws them coral); every other plot on the shared graph keeps it unchanged. */
export const landmarkCrimsonGraph: AuthorGraph = landmark({}, { tint: [0.62, 0.12, 0.07], edge: 80 });
