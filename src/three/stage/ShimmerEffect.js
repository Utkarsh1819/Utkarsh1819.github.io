import { Effect } from 'postprocessing'
import { Uniform, Vector4 } from 'three'

/** Heat-haze distortion: wobbles screen UVs inside a rectangle (uRect = x, y, w, h in UV space). */
const frag = /* glsl */ `
uniform vec4 uRect;
uniform float uTime;
uniform float uStrength;
void mainUv(inout vec2 uv) {
  if (uStrength < 0.001) return;
  vec2 p = (uv - uRect.xy) / max(uRect.zw, vec2(1e-4));
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return;
  float fall = smoothstep(0.0, 0.3, p.y) * smoothstep(1.0, 0.55, p.y) * smoothstep(0.0, 0.18, p.x) * smoothstep(1.0, 0.82, p.x);
  float k = uStrength * fall;
  uv.x += (sin(p.y * 38.0 - uTime * 5.5) * 0.0022 + sin(p.y * 17.0 + p.x * 9.0 + uTime * 3.7) * 0.0016) * k;
  uv.y += cos(p.x * 29.0 + uTime * 4.6) * 0.0018 * k;
}`

export class ShimmerEffect extends Effect {
  constructor() {
    super('ShimmerEffect', frag, {
      uniforms: new Map([
        ['uRect', new Uniform(new Vector4(0, 0, 0, 0))],
        ['uTime', new Uniform(0)],
        ['uStrength', new Uniform(0)],
      ]),
    })
  }
}
