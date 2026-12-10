import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const vert = /* glsl */ `
attribute float aSeed; attribute vec3 aOrigin;
uniform float uTime; uniform float uRate; uniform float uSize; uniform float uScale;
varying float vT; varying float vA;
float h(float n){ return fract(sin(n) * 43758.5453); }
void main(){
  float k = uTime * 0.35 + aSeed;
  float t = fract(k);
  float s = aSeed * 31.0 + floor(k) * 3.1;
  vec3 p = aOrigin + vec3((h(s) - 0.5) * 0.4 + t * 0.6, t * 2.4, (h(s + 2.0) - 0.5) * 0.4) * uScale;
  p.x += sin(t * 5.0 + s) * 0.12 * uScale;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.35 + t * 1.6) * uScale / -mv.z;
  vT = t;
  vA = step(h(s + 7.0), uRate); // fewer puffs when the engine idles
}`
const frag = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity; varying float vT; varying float vA;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float soft = smoothstep(0.5, 0.0, d);
  float a = soft * soft * smoothstep(0.0, 0.12, vT) * (1.0 - vT) * uOpacity * vA;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
}`

/** Soft steam / exhaust puffs (GPU points). `rateRef.current` 0–1 controls density. */
export default function Steam({ origins, count = 60, size = 220, scale = 1, color = '#cfd6de', opacity = 0.35, rateRef }) {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const origin = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      origin.set(origins[i % origins.length], i * 3)
      seed[i] = Math.random()
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aOrigin', new THREE.BufferAttribute(origin, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { uTime: { value: 0 }, uRate: { value: 1 }, uSize: { value: size }, uScale: { value: scale }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
      transparent: true,
      depthWrite: false,
    })
    return { geo: g, mat: m }
  }, [origins, count, size, scale, color, opacity])
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat])
  useFrame((_, dt) => {
    const rate = rateRef ? rateRef.current : 1
    mat.uniforms.uTime.value += Math.min(dt, 0.05) * (0.6 + rate * 1.2)
    mat.uniforms.uRate.value = 0.25 + rate * 0.75
  })
  return <points geometry={geo} material={mat} frustumCulled={false} />
}
