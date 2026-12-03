// The open plots' lights and waters in TSL, compiled to graph IR by the SDK's graph(): the glow and pool flicker (NM10),
// the pools' lantern streaks (OB2), molten lava (OB4), the shallow lagoon (OB5) and the live poster.
import { cameraPosition, cos, dot, fract, length, max, min, mix, oneMinus, positionWorld, saturate, sin, smoothstep, sub, time, uv, vec2, vec3 } from 'three/tsl';
import type { AuthorGraph } from '@wildshard/sdk/bake/materialGraph';
import { graph, graphInputs, namedMeshMap, noise, param } from '@wildshard/sdk/materials';

const vc = graphInputs.vertexColour;
/** Each light's flicker: two sines on their own phase (world position), ±`amount` around 1. */
const phase = positionWorld.x.mul(0.31).add(positionWorld.z.mul(0.23));
const wave = sin(time.mul(9).add(phase)).mul(sin(time.mul(5.3).add(phase.mul(1.7))));
function flicker(amount: number) {
  return wave.mul(param('amount', { type: 'float', value: amount, min: 0, max: 1 })).add(1);
}

/** NM10: the lanterns and windows flicker a little (unlit, glow x2.4 ±12 %); the glow also moves and lights the marked
 *  fireflies and sky lanterns (kit.mjs `mover`): a vertex green near 0 marks a mover, its red its seed (over 0.5 a sky
 *  lantern, else a firefly), its blue a mote's tint (emerald to frost) over the sky lantern's colour. */
function glowFlicker(): AuthorGraph {
  const flick = flicker(0.12), intensity = param('intensity', { type: 'float', value: 2.4, min: 0, max: 64 });
  const out = vc.mul(intensity).mul(flick);
  const mover = saturate(sub(1, vc.y.mul(300)));
  const seed = vc.x, lantern = saturate(seed.sub(0.5).mul(1000)), p6 = seed.mul(6.2832);
  // a firefly: a slow wander and a blink
  const fOff = vec3(sin(time.mul(0.7).add(p6.mul(3))).mul(0.8), sin(time.mul(1.1).add(p6.mul(5))).mul(0.35), cos(time.mul(0.6).add(p6.mul(7))).mul(0.8));
  const fPulse = saturate(sin(time.mul(2.3).add(p6.mul(11))).mul(1.6).sub(0.4));
  const fLit = param('firefly', { type: 'colour', value: [1, 1, 0.47] }).mul(fPulse).mul(intensity);
  // a sky lantern: a slow rise and drift, in its colour or its mote's tint
  const lOff = vec3(sin(time.mul(0.12).add(p6.mul(9))).mul(2), sin(time.mul(0.35).add(p6.mul(4))).mul(1.4), cos(time.mul(0.1).add(p6.mul(5))).mul(2));
  const vb = vc.z, kb = saturate(vb.mul(1000));
  const tint = mix(param('moteEmerald', { type: 'colour', value: [0.3, 1, 0.5] }), param('moteFrost', { type: 'colour', value: [0.85, 0.93, 1] }), vb);
  const lLit = mix(param('skyLantern', { type: 'colour', value: [1, 0.55, 0.2] }), tint, kb).mul(flick).mul(intensity);
  const offset = fOff.add(lOff.sub(fOff).mul(lantern)).mul(mover);
  const final = out.add(fLit.add(lLit.sub(fLit).mul(lantern)).sub(out).mul(mover));
  return graph({ model: 'unlit', doubleSided: false, vertex: { offset }, surface: { colour: final } });
}

const POOL_EFFECT = { blend: 'additive', depthWrite: false, fog: false, singlePass: true } as const;
/** The pool flicker (additive, pool x1.2 ±8 %, its light shaped soft toward its peak), and its steam: a vertex whose blue
 *  is over its red by 0.5 rises, sways and fades as steam. */
function pool() {
  const flick = flicker(0.08), intensity = param('intensity', { type: 'float', value: 1.2, min: 0, max: 64 });
  const tp = saturate(dot(vc, vec3(0.2126, 0.7152, 0.0722)).div(param('peak', { type: 'float', value: 0.23, min: 0.01, max: 4 })));
  const soft = vc.mul(smoothstep(0, 1, tp).div(max(tp, 0.001)));
  const poolOut = soft.mul(intensity).mul(flick);
  const vg = vc.y, steamOn = saturate(vc.z.sub(vc.x).sub(0.5).mul(1000));
  const rise = fract(time.mul(0.35).add(vg.mul(5.3)));
  const sx = sin(time.mul(0.9).add(vg.mul(13))).mul(0.3).mul(rise), sz = cos(time.mul(0.8).add(vg.mul(7))).mul(0.3).mul(rise);
  const steamOffset = vec3(sx, rise.mul(2.4), sz).mul(steamOn);
  const steamOut = param('steam', { type: 'colour', value: [0.34, 0.32, 0.3] }).mul(smoothstep(0, 0.2, rise).mul(sub(1, rise)));
  return { poolOut, steamOut, steamOn, steamOffset };
}
function poolFlicker(): AuthorGraph {
  const { poolOut, steamOut, steamOn, steamOffset } = pool();
  return graph({ model: 'unlit', doubleSided: false, effectState: POOL_EFFECT, vertex: { offset: steamOffset }, surface: { colour: mix(poolOut, steamOut, steamOn) } });
}
/** OB2: the pool flicker plus the lanterns' reflections the bake lays on its water (kit.mjs waterStreaks): a streak quad's
 *  u past 0.5 stretches toward the camera, as far as the mirrored lamp reaches, banded and soft across. */
function poolStreaks(): AuthorGraph {
  const { poolOut, steamOut, steamOn, steamOffset } = pool();
  const poolMix = mix(poolOut, steamOut, steamOn);
  const uvs = uv(), ux = uvs.x, uy = uvs.y;
  const mask = smoothstep(0.4, 0.6, ux), al = saturate(ux.sub(1));
  const toCamera = cameraPosition.sub(positionWorld), flat = vec2(toCamera.x, toCamera.z);
  const dist = length(flat), dir = flat.div(max(dist, 0.01)), dx = dir.x, dz = dir.y;
  const lampHeight = param('lampHeight', { type: 'float', value: 3, min: 0.1, max: 40 });
  const mirror = lampHeight.div(lampHeight.add(max(toCamera.y, 0.2)));
  const len = min(min(dist.mul(mirror).mul(2.5), dist.mul(0.85)), param('streakLength', { type: 'float', value: 60, min: 0, max: 60 }));
  const wid = param('streakWidth', { type: 'float', value: 0.15, min: 0, max: 4 }).mul(dist.mul(0.008).add(1));
  const aL = al.mul(len), sW = uy.mul(wid);
  const sOff = vec3(dx.mul(aL).add(dz.mul(sW)), 0, dz.mul(aL).sub(dx.mul(sW)));
  const offset = steamOffset.add(sOff.mul(mask));
  const sid = uy.add(sin(dist.mul(1.9).sub(time.mul(1.4)).add(phase)).mul(0.3));
  const across = saturate(oneMinus(sid.mul(sid))), acr = across.mul(across);
  const along = smoothstep(0.05, 0.4, al).mul(oneMinus(smoothstep(0.6, 1, al)));
  const bands = sin(dist.mul(2.8).add(time.mul(1.6)).add(phase.mul(3))).mul(0.4).add(0.6);
  const streakOut = vc.mul(acr.mul(along).mul(bands).mul(param('streak', { type: 'float', value: 0.8, min: 0, max: 8 })));
  return graph({ model: 'unlit', doubleSided: false, effectState: POOL_EFFECT, vertex: { offset }, surface: { colour: mix(poolMix, streakOut, mask) } });
}

/** OB4: molten lava, unlit: its vertex colour as the molten colour, dark crust plates drifting over it in world metres. */
function lava(): AuthorGraph {
  const xz = positionWorld.xz, tf = time.mul(param('flow', { type: 'float', value: 1, min: 0, max: 8 }));
  const n1 = noise(xz.mul(0.11).add(vec2(tf.mul(0.06), tf.mul(0.025))));
  const n2 = noise(xz.mul(0.29).add(vec2(tf.mul(-0.04), tf.mul(0.05))));
  const heat = saturate(n1.mul(0.65).add(n2.mul(0.35)).mul(0.5).add(0.5));
  const crust = smoothstep(param('crustLo', { type: 'float', value: 0.55, min: 0, max: 1 }), param('crustHi', { type: 'float', value: 0.72, min: 0, max: 1 }), heat);
  const molten = oneMinus(crust.mul(0.85));
  const pulse = sin(time.mul(1.7).add(n2.mul(3))).mul(0.08).add(1);
  const hot = vc.mul(param('intensity', { type: 'float', value: 1.2, min: 0, max: 16 })).mul(pulse);
  const surface = mix(param('crustColour', { type: 'colour', value: [0.035, 0.018, 0.012] }), hot, molten);
  const core = param('coreTint', { type: 'colour', value: [0.3, 0.08, 0] }).mul(oneMinus(smoothstep(0, 0.28, heat)));
  return graph({ model: 'unlit', doubleSided: false, surface: { colour: surface.add(core) } });
}

/** OB5: a shallow lagoon: its vertex colour lifted, a slow swell and a bright caustic web where two drifting world-metre
 *  noise fields cross. */
function lagoon(): AuthorGraph {
  const xz = positionWorld.xz, tf = time.mul(param('drift', { type: 'float', value: 1, min: 0, max: 8 }));
  const n1 = noise(xz.mul(0.42).add(vec2(tf.mul(0.11), tf.mul(0.05))));
  const n2 = noise(xz.mul(0.5).add(vec2(tf.mul(-0.06), tf.mul(0.1))));
  const e1 = saturate(oneMinus(n1.sub(n2).abs())), e2 = e1.mul(e1), e4 = e2.mul(e2);
  const web = smoothstep(0.3, 0.85, e4.mul(e4));
  const bt = tf.mul(0.03), swell = noise(xz.mul(0.07).add(vec2(bt, bt))).mul(0.08).add(1);
  const base = vc.mul(param('shallow', { type: 'float', value: 0.86, min: 0, max: 4 })).mul(swell);
  const glint = web.mul(param('glint', { type: 'float', value: 0.55, min: 0, max: 4 }));
  return graph({ model: 'standard', doubleSided: false,
    surface: { colour: base.add(vec3(glint, glint, glint)), roughness: param('roughness', { type: 'float', value: 0.18, min: 0, max: 1 }), metalness: 0 } });
}

export const glowFlickerGraph: AuthorGraph = glowFlicker();
export const poolFlickerGraph: AuthorGraph = poolFlicker();
export const poolStreaksGraph: AuthorGraph = poolStreaks();
export const lavaGraph: AuthorGraph = lava();
export const lagoonGraph: AuthorGraph = lagoon();
/** The live poster: its picture as it is, unlit and unfogged. */
export const posterGraph: AuthorGraph = graph({ model: 'unlit', effectState: { fog: false, output: 'colour' }, surface: { colour: namedMeshMap('colourOrVertex').xyz } });
