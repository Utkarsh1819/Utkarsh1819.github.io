import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { FIN_TYPES } from './constants'
import { useSlot } from './stage/slotRuntime'

/* Envelope 68 × 23 × 40 mm  →  1 unit = 20 mm  →  3.4 × 1.15 × 2.0 */
const LX = 3.4
const LZ = 2.0
const BASE = 0.15
const FIN_H = 1.0
const Y0 = -0.55 // base bottom
const FIN_Y = Y0 + BASE


/* ── heat-map shader: temperature from fin height + streamwise position ── */
const vert = /* glsl */ `
  varying vec3 vPos; varying vec3 vN;
  void main(){
    mat4 mm = modelMatrix;
    #ifdef USE_INSTANCING
      mm = modelMatrix * instanceMatrix;
    #endif
    vec4 w = mm * vec4(position,1.0);
    vPos = w.xyz; vN = normalize(mat3(mm) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`
const frag = /* glsl */ `
  uniform float uTime; uniform float uHot; uniform vec3 uCam;
  varying vec3 vPos; varying vec3 vN;
  vec3 ramp(float t){
    vec3 c0=vec3(0.10,0.28,0.85), c1=vec3(0.25,0.71,1.0), c2=vec3(1.0,0.82,0.29), c3=vec3(1.0,0.42,0.10), c4=vec3(0.85,0.12,0.05);
    t=clamp(t,0.0,1.0);
    if(t<0.25) return mix(c0,c1,t/0.25);
    if(t<0.5) return mix(c1,c2,(t-0.25)/0.25);
    if(t<0.8) return mix(c2,c3,(t-0.5)/0.3);
    return mix(c3,c4,(t-0.8)/0.2);
  }
  void main(){
    float h = clamp((vPos.y - ${FIN_Y.toFixed(3)}) / ${FIN_H.toFixed(3)}, 0.0, 1.0);
    float x = (vPos.x + ${(LX / 2).toFixed(3)}) / ${LX.toFixed(3)};
    float T = (1.0 - pow(h, 0.8)) * 0.82 * uHot + x * 0.18;
    vec3 col = ramp(T);
    float iso = smoothstep(0.03, 0.0, abs(fract(T * 9.0 - uTime * 0.15) - 0.5) - 0.46);
    col = mix(col, col * 1.35, iso * 0.5);
    vec3 n = normalize(vN);
    float diff = 0.35 + 0.65 * max(dot(n, normalize(vec3(0.4, 0.9, 0.5))), 0.0);
    float rim = pow(1.0 - max(dot(n, normalize(uCam - vPos)), 0.0), 3.0);
    gl_FragColor = vec4(col * diff + rim * 0.25, 1.0);
  }`

function dimpledFin(thick, hi) {
  const g = new THREE.BoxGeometry(LX * 0.96, FIN_H, thick, hi ? 72 : 36, hi ? 22 : 12, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i)
    if (Math.abs(Math.abs(z) - thick / 2) > 1e-4) continue
    const x = p.getX(i)
    const y = p.getY(i)
    // hexagonal dimple pattern
    const cx = 0.34
    const cy = 0.24
    const row = Math.round(y / cy)
    const off = row % 2 ? cx / 2 : 0
    const dx = x - (Math.round((x - off) / cx) * cx + off)
    const dy = y - row * cy
    const d = Math.sqrt(dx * dx + dy * dy)
    const depth = d < 0.09 ? Math.cos((d / 0.09) * Math.PI * 0.5) * thick * 0.42 : 0
    p.setZ(i, z - Math.sign(z) * depth)
  }
  g.computeVertexNormals()
  return g
}

function taperedFin(base, tip) {
  const s = new THREE.Shape()
  s.moveTo(-base / 2, 0)
  s.lineTo(base / 2, 0)
  s.lineTo(tip / 2, FIN_H)
  s.lineTo(-tip / 2, FIN_H)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: LX * 0.96, bevelEnabled: false })
  g.rotateY(Math.PI / 2)
  g.translate(-LX * 0.48, -FIN_H / 2, 0)
  return g
}

function Fins({ type, material, hi }) {
  const ref = useRef()
  const items = useMemo(() => {
    if (type === 'pin') {
      const out = []
      const nx = 11
      const nz = 7
      for (let i = 0; i < nx; i++)
        for (let k = 0; k < nz; k++) {
          const x = -LX * 0.45 + (i / (nx - 1)) * LX * 0.9
          const z = -LZ * 0.42 + (k / (nz - 1)) * LZ * 0.84 + (i % 2 ? 0.06 : -0.06)
          out.push([x, z])
        }
      return { geo: new THREE.CylinderGeometry(0.06, 0.07, FIN_H, hi ? 16 : 8), pos: out }
    }
    const n = 9
    const zs = Array.from({ length: n }, (_, i) => -LZ * 0.44 + (i / (n - 1)) * LZ * 0.88)
    const geo =
      type === 'tapered'
        ? taperedFin(0.12, 0.035)
        : type === 'dimpled'
          ? dimpledFin(0.07, hi)
          : new THREE.BoxGeometry(LX * 0.96, FIN_H, 0.06)
    return { geo, pos: zs.map((z) => [0, z]) }
  }, [type, hi])
  useEffect(() => () => items.geo.dispose(), [items])
  useEffect(() => {
    const m4 = new THREE.Matrix4()
    items.pos.forEach(([x, z], i) => ref.current.setMatrixAt(i, m4.makeTranslation(x, FIN_Y + FIN_H / 2, z)))
    ref.current.instanceMatrix.needsUpdate = true
  }, [items])
  // one draw call for all fins (77 pins → 1 instanced mesh)
  return <instancedMesh key={type} ref={ref} args={[items.geo, material, items.pos.length]} />
}

/* ── airflow streamlines: dashes flowing along precomputed lines (GPU-animated) ── */
const lineVert = /* glsl */ `
  attribute float aU; varying float vU; varying float vSeed; attribute float aSeed;
  void main(){ vU = aU; vSeed = aSeed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`
const lineFrag = /* glsl */ `
  uniform float uTime; varying float vU; varying float vSeed;
  void main(){
    float dash = smoothstep(0.0, 0.25, fract(vU * 7.0 - uTime * 0.9 + vSeed)) * smoothstep(1.0, 0.7, fract(vU * 7.0 - uTime * 0.9 + vSeed));
    vec3 cold = vec3(0.25, 0.71, 1.0); vec3 warm = vec3(1.0, 0.54, 0.24);
    vec3 c = mix(cold, warm, smoothstep(0.25, 0.85, vU));
    float edge = smoothstep(0.0, 0.08, vU) * smoothstep(1.0, 0.92, vU);
    gl_FragColor = vec4(c * 1.6, dash * edge * 0.95);
  }`

function Streamlines({ type, hi }) {
  const geo = useMemo(() => {
    const n = 9
    const gaps = Array.from({ length: n - 1 }, (_, i) => -LZ * 0.44 + ((i + 0.5) / (n - 1)) * LZ * 0.88)
    const heights = hi ? [0.2, 0.45, 0.7, 0.92] : [0.3, 0.75]
    const seg = 90
    const pos = []
    const u = []
    const seed = []
    gaps.forEach((z0, gi) =>
      heights.forEach((hf, hj) => {
        const y = FIN_Y + hf * FIN_H
        const sd = (gi * 0.37 + hj * 0.21) % 1
        let prev = null
        for (let k = 0; k <= seg; k++) {
          const t = k / seg
          const x = -LX / 2 - 0.8 + t * (LX + 1.6)
          const inside = x > -LX / 2 && x < LX / 2
          const wig =
            type === 'pin' ? (inside ? Math.sin(x * 9 + gi) * 0.06 : 0) : type === 'dimpled' ? (inside ? Math.sin(x * 18 + gi) * 0.014 : 0) : 0
          const yy = y + (type === 'tapered' && inside ? (hf - 0.5) * 0.06 * Math.sin(t * Math.PI) : 0)
          const p = [x, yy, z0 + wig]
          if (prev) {
            pos.push(...prev.p, ...p)
            u.push(prev.t, t)
            seed.push(sd, sd)
          }
          prev = { p, t }
        }
      }),
    )
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('aU', new THREE.Float32BufferAttribute(u, 1))
    g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 1))
    return g
  }, [type, hi])
  const mat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: lineVert, fragmentShader: lineFrag, uniforms: { uTime: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    [],
  )
  useEffect(() => () => geo.dispose(), [geo])
  useEffect(() => () => mat.dispose(), [mat])
  useFrame((_, dt) => (mat.uniforms.uTime.value += Math.min(dt, 0.05)))
  return <lineSegments geometry={geo} material={mat} frustumCulled={false} />
}

/** Interactive heat-sink scene (put inside a Canvas). */
export default function HeatSinkScene({ type = 'plate', detail = 'high', animate = true, interactive = true }) {
  const spinner = useRef()
  const slot = useSlot()
  const hi = detail === 'high'
  const mat = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { uTime: { value: 0 }, uHot: { value: 1 }, uCam: { value: new THREE.Vector3() } } }),
    [],
  )
  useEffect(() => () => mat.dispose(), [mat])
  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uCam.value.copy(state.camera.position)
    mat.uniforms.uHot.value = THREE.MathUtils.lerp(mat.uniforms.uHot.value, FIN_TYPES[type].hot, 0.08)
    if (!interactive && animate && spinner.current) spinner.current.rotation.y += 0.004
  })

  return (
    <>
      {interactive && (
        <OrbitControls domElement={slot?.track} enablePan={false} enableZoom={false} minDistance={3.2} maxDistance={7} autoRotate={animate} autoRotateSpeed={0.6} enableDamping makeDefault />
      )}
      <group ref={spinner} rotation={[0, -0.5, 0]}>
        <mesh material={mat} position={[0, Y0 + BASE / 2, 0]}>
          <boxGeometry args={[LX, BASE, LZ]} />
        </mesh>
        <Fins type={type} material={mat} hi={hi} />
        {/* heat source pad (13.4 W) */}
        <mesh position={[0, Y0 - 0.05, 0]}>
          <boxGeometry args={[1.2, 0.1, 1.0]} />
          <meshStandardMaterial color="#ff5a00" emissive="#ff3d00" emissiveIntensity={1.5} toneMapped={false} />
        </mesh>
        <Streamlines type={type} hi={hi} />
        {/* inlet arrow */}
        <mesh position={[-LX / 2 - 0.65, FIN_Y + FIN_H / 2, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.12, 0.3, 12]} />
          <meshBasicMaterial color="#3fb6ff" />
        </mesh>
      </group>
    </>
  )
}
