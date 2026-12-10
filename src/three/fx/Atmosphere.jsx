import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const shaftVert = /* glsl */ `
varying float vH; varying float vF;
void main(){
  vH = uv.y;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec3 n = normalize(mat3(modelMatrix) * normal);
  vec3 v = normalize(cameraPosition - w.xyz);
  vF = pow(abs(dot(n, v)), 1.6);
  gl_Position = projectionMatrix * viewMatrix * w;
}`
const shaftFrag = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity; varying float vH; varying float vF;
void main(){
  float a = smoothstep(0.0, 0.85, vH) * vF * uOpacity;
  gl_FragColor = vec4(uColor, a);
}`

/** Fake god rays: open cones with an additive gradient (no volumetrics). */
export function LightShafts({ shafts, color = '#9fd2ff', opacity = 0.09 }) {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.ConeGeometry(1, 1, 28, 1, true)
    g.translate(0, -0.5, 0) // apex at the origin, opening downwards
    const m = new THREE.ShaderMaterial({
      vertexShader: shaftVert,
      fragmentShader: shaftFrag,
      uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geo: g, mat: m }
  }, [color, opacity])
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat])
  return shafts.map((s, i) => (
    <mesh key={i} geometry={geo} material={mat} position={s.position} scale={[s.radius, s.height, s.radius]} rotation={s.rotation ?? [0, 0, 0.12]} renderOrder={5} />
  ))
}

const dustVert = /* glsl */ `
attribute float aSeed;
uniform float uTime; uniform float uSize; uniform float uH;
varying float vA;
void main(){
  vec3 p = position;
  p.y = mod(p.y + uTime * (0.06 + aSeed * 0.08), uH) - uH * 0.5;
  p.x += sin(uTime * 0.3 + aSeed * 40.0) * 0.25;
  p.z += cos(uTime * 0.23 + aSeed * 23.0) * 0.25;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (0.5 + aSeed) / -mv.z;
  vA = 0.35 + 0.65 * fract(aSeed * 91.0);
}`
const dustFrag = /* glsl */ `
uniform vec3 uColor; varying float vA;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vA * 0.7;
  gl_FragColor = vec4(uColor, a);
}`

/** Dust motes drifting inside light-shaft volumes (GPU animated points). */
export function DustMotes({ volumes, count = 400, size = 46, color = '#dcecff' }) {
  const { geo, mat } = useMemo(() => {
    const H = 8
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const v = volumes[i % volumes.length]
      const a = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * v.radius
      pos.set([v.position[0] + Math.cos(a) * r, (Math.random() - 0.5) * H, v.position[2] + Math.sin(a) * r], i * 3)
      seed[i] = Math.random()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    const m = new THREE.ShaderMaterial({
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      uniforms: { uTime: { value: 0 }, uSize: { value: size }, uH: { value: H }, uColor: { value: new THREE.Color(color) } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geo: g, mat: m }
  }, [volumes, count, size, color])
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat])
  useFrame((_, dt) => (mat.uniforms.uTime.value += Math.min(dt, 0.05)))
  return <points geometry={geo} material={mat} position={[0, 1.2, 0]} frustumCulled={false} />
}

/** Soft baked contact-shadow blob (one tiny canvas texture shared by every machine). */
let blobTex
export function shadowTexture() {
  if (blobTex) return blobTex
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64)
  grd.addColorStop(0, 'rgba(0,0,0,0.75)')
  grd.addColorStop(0.55, 'rgba(0,0,0,0.35)')
  grd.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  blobTex = new THREE.CanvasTexture(c)
  return blobTex
}
export function ShadowBlob({ position, scale = [4, 3] }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={scale} />
      <meshBasicMaterial map={shadowTexture()} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
