import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { amplification } from './constants'
import { useSlot } from './stage/slotRuntime'

const L = 4
/** Free–free first bending mode (βL = 4.730), normalised to ±1. */
const BETA = 4.73004
const SIGMA = 0.982502
const phiRaw = (xi) => Math.cosh(BETA * xi) + Math.cos(BETA * xi) - SIGMA * (Math.sinh(BETA * xi) + Math.sin(BETA * xi))
const PHI_MAX = 2
export const phi = (xi) => phiRaw(xi) / PHI_MAX


const DISCS = [0.3, 0.5, 0.7]
const NODES = [0.2242, 0.7758]

/** Rotor shaft with three discs: live whirling mode-shape (vertex displacement). */
export default function RotorScene({ rpmRef, materials, detail = 'high', animate = true, interactive = true }) {
  const hi = detail === 'high'
  const shaft = useRef()
  const discRefs = useRef([])
  const discMat = useMemo(() => materials.warm.clone(), [materials])
  useEffect(() => () => discMat.dispose(), [discMat])
  const slot = useSlot()
  // whirl displacement runs in the vertex shader (no per-frame CPU vertex loop)
  const { geo, shaftMat } = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.09, 0.09, L, hi ? 20 : 10, hi ? 120 : 50)
    g.rotateZ(Math.PI / 2)
    const m = materials.steel.clone()
    m.userData.uniforms = { uCy: { value: 0 }, uCz: { value: 0 } }
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, m.userData.uniforms)
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uCy; uniform float uCz;
          float phiMode(float xi){ float b = ${BETA.toFixed(5)} * xi; return (cosh(b) + cos(b) - ${SIGMA.toFixed(6)} * (sinh(b) + sin(b))) / ${PHI_MAX.toFixed(1)}; }`,
        )
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float ph = phiMode((position.x + ${(L / 2).toFixed(2)}) / ${L.toFixed(1)});
          transformed.y += ph * uCy; transformed.z += ph * uCz;`)
    }
    m.customProgramCacheKey = () => 'rotor-whirl'
    return { geo: g, shaftMat: m }
  }, [hi, materials])
  useEffect(() => () => (geo.dispose(), shaftMat.dispose()), [geo, shaftMat])
  const state = useRef({ whirl: 0, spin: 0, amp: 0 })

  useFrame((_, dtRaw) => {
    const dt = animate ? Math.min(dtRaw, 0.05) : 0
    const rpm = rpmRef.current
    const H = Math.min(amplification(rpm), 9)
    const s = state.current
    s.amp = THREE.MathUtils.lerp(s.amp, 0.028 * H, animate ? 0.06 : 1)
    s.whirl += dt * Math.PI * 2 * (0.25 + (rpm / 12000) * 2.2)
    s.spin += dt * (rpm / 60) * 0.35
    const cy = Math.cos(s.whirl) * s.amp
    const cz = Math.sin(s.whirl) * s.amp

    shaftMat.userData.uniforms.uCy.value = cy
    shaftMat.userData.uniforms.uCz.value = cz

    DISCS.forEach((xi, k) => {
      const d = discRefs.current[k]
      if (!d) return
      const p = phi(xi)
      const slope = (phi(xi + 0.01) - phi(xi - 0.01)) / (0.02 * L)
      d.position.set(-L / 2 + xi * L, p * cy, p * cz)
      d.rotation.set(s.spin, -slope * cz, slope * cy)
    })
    discMat.emissiveIntensity = THREE.MathUtils.clamp((H - 1) / 5, 0, 1.6)
  })

  return (
    <>
      {interactive && <OrbitControls domElement={slot?.track} enablePan={false} enableZoom={false} minPolarAngle={0.9} maxPolarAngle={2.0} enableDamping makeDefault />}
      <group rotation={[0.25, -0.45, 0]}>
        <mesh ref={shaft} geometry={geo} material={shaftMat} frustumCulled={false} />
        {DISCS.map((xi, k) => (
          <group key={xi} ref={(el) => (discRefs.current[k] = el)}>
            <mesh material={k === 1 ? discMat : materials.brushed} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[k === 1 ? 0.55 : 0.42, k === 1 ? 0.55 : 0.42, 0.1, hi ? 40 : 16]} />
            </mesh>
            {[0, 1, 2, 3, 4, 5].map((j) => (
              <mesh key={j} material={materials.dark} position={[0.055, Math.cos((j / 6) * Math.PI * 2) * 0.28, Math.sin((j / 6) * Math.PI * 2) * 0.28]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.03, 0.03, 0.03, 6]} />
              </mesh>
            ))}
          </group>
        ))}
        {/* bearing pedestals at the mode's node points */}
        {NODES.map((xi) => (
          <group key={xi} position={[-L / 2 + xi * L, 0, 0]}>
            <mesh material={materials.dark} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.16, 0.05, 10, hi ? 28 : 12]} />
            </mesh>
            <mesh material={materials.black} position={[0, -0.45, 0]}>
              <boxGeometry args={[0.2, 0.6, 0.36]} />
            </mesh>
            <mesh material={materials.dark} position={[0, -0.78, 0]}>
              <boxGeometry args={[0.5, 0.08, 0.6]} />
            </mesh>
          </group>
        ))}
        {/* undeformed centreline */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.004, 0.004, L + 0.6, 4]} />
          <meshBasicMaterial color="#3fb6ff" transparent opacity={0.6} />
        </mesh>
      </group>
    </>
  )
}
