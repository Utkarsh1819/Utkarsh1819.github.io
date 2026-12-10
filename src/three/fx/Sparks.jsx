import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { bus } from '../../lib/machineBus'

const vert = /* glsl */ `
attribute vec3 aOrigin; attribute float aSeed; attribute float aGate;
uniform float uTime; uniform float uBurst; uniform float uWidth; uniform float uDuty;
varying float vLife; varying float vAcross;
float h(float n){ return fract(sin(n) * 43758.5453); }
void main(){
  float k = uTime * 0.85 + aSeed * 7.13;
  float life = fract(k);
  float cycle = floor(k);
  float s = aSeed * 13.7 + cycle * 1.37;
  vec3 dir = normalize(vec3(h(s) - 0.5, h(s + 1.7) * 0.9 + 0.25, h(s + 3.1) - 0.5));
  float spd = 1.4 + h(s + 5.3) * 2.6;
  float t = life * 0.85;
  vec3 g = vec3(0.0, -6.0, 0.0);
  vec3 p = aOrigin + dir * spd * t + 0.5 * g * t * t;
  vec3 vel = dir * spd + g * t;
  // welding happens in bursts: each emitter is live for part of its cycle
  float gate = max(step(1.0 - uDuty, fract(cycle * 0.37 + aGate)), uBurst);
  vec4 a = modelViewMatrix * vec4(p, 1.0);
  vec4 b = modelViewMatrix * vec4(p - vel * 0.045, 1.0);
  vec2 d = normalize(a.xy - b.xy + 1e-5);
  vec2 n = vec2(-d.y, d.x);
  vec4 mv = mix(b, a, position.y + 0.5);
  mv.xy += n * position.x * uWidth;
  vLife = life;
  vAcross = position.x * 2.0;
  gl_Position = projectionMatrix * mv;
  if (gate < 0.5 || life > 0.97) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`
const frag = /* glsl */ `
uniform vec3 uColor; varying float vLife; varying float vAcross;
void main(){
  float a = (1.0 - vLife) * (1.0 - abs(vAcross));
  gl_FragColor = vec4(uColor * (2.6 - vLife * 1.6), a);
}`

/**
 * Welding sparks with short motion-blur trails — instanced quads, fully GPU-animated
 * (no per-particle CPU work). `burst` ref (0–1) forces all emitters on (celebration).
 */
export default function Sparks({ emitters, count = 160, duty = 0.45, width = 0.012, color = '#ffb35c', burstRef, dutyRef }) {
  const { geo, mat } = useMemo(() => {
    const quad = new THREE.PlaneGeometry(1, 1)
    const g = new THREE.InstancedBufferGeometry()
    g.index = quad.index
    g.setAttribute('position', quad.getAttribute('position'))
    const origin = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    const gate = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const e = i % emitters.length
      origin.set(emitters[e], i * 3)
      seed[i] = Math.random()
      gate[i] = e * 0.31
    }
    g.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(origin, 3))
    g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1))
    g.setAttribute('aGate', new THREE.InstancedBufferAttribute(gate, 1))
    g.instanceCount = count
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { uTime: { value: 0 }, uBurst: { value: 0 }, uWidth: { value: width }, uDuty: { value: duty }, uColor: { value: new THREE.Color(color) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    })
    return { geo: g, mat: m }
  }, [emitters, count, duty, width, color])
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat])

  useFrame((_, dt) => {
    mat.uniforms.uTime.value += Math.min(dt, 0.05) * (0.7 + bus.speed * 0.3)
    mat.uniforms.uBurst.value = burstRef ? (burstRef.current > 0.5 ? 1 : 0) : 0
    if (dutyRef) mat.uniforms.uDuty.value = dutyRef.current
  })
  return <mesh geometry={geo} material={mat} frustumCulled={false} />
}
