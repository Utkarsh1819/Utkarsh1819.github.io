import { forwardRef, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/** Spoked flywheel (rotates about local z). */
export const Flywheel = forwardRef(function Flywheel({ radius = 0.8, width = 0.18, spokes = 6, materials, hi = true, ...props }, ref) {
  const seg = hi ? 48 : 20
  return (
    <group ref={ref} {...props}>
      <mesh material={materials.brushed} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius, width, seg, 1, true]} />
      </mesh>
      <mesh material={materials.dark} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius - 0.04, 0.06, 8, seg]} />
      </mesh>
      <mesh material={materials.steel} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.18, radius * 0.18, width * 1.4, 16]} />
      </mesh>
      {Array.from({ length: spokes }, (_, i) => (
        <mesh key={i} material={materials.dark} rotation={[0, 0, (i / spokes) * Math.PI * 2]} position={[0, 0, 0]}>
          <boxGeometry args={[0.07, radius * 1.9, width * 0.5]} />
        </mesh>
      ))}
      {/* timing mark so the spin reads */}
      <mesh material={materials.hot} position={[radius * 0.72, 0, width * 0.3]}>
        <boxGeometry args={[0.12, 0.05, 0.02]} />
      </mesh>
    </group>
  )
})

/** V-groove pulley (rotates about local z). */
export const Pulley = forwardRef(function Pulley({ radius = 0.4, width = 0.14, materials, rotationRef, ...props }, ref) {
  const inner = useRef()
  useFrame(() => {
    if (rotationRef && inner.current) inner.current.rotation.z = -rotationRef.current
  })
  const geo = useMemo(() => {
    const r = radius
    const pts = [[r * 0.25, -width / 2], [r, -width / 2], [r * 1.04, -width * 0.36], [r * 0.86, 0], [r * 1.04, width * 0.36], [r, width / 2], [r * 0.25, width / 2]]
    const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 32)
    g.rotateX(Math.PI / 2)
    return g
  }, [radius, width])
  useEffect(() => () => geo.dispose(), [geo])
  return (
    <group ref={ref} {...props}>
      <group ref={inner}>
        <mesh geometry={geo} material={materials.steel} />
        {[0, 1, 2].map((i) => (
          <mesh key={i} material={materials.dark} rotation={[0, 0, (i / 3) * Math.PI]}>
            <boxGeometry args={[radius * 1.6, 0.05, width * 0.5]} />
          </mesh>
        ))}
      </group>
    </group>
  )
})

/** Points around an open belt wrapped on two circles (in the XY plane). */
function beltLoop(c1, r1, c2, r2, n = 120) {
  const dx = c2[0] - c1[0]
  const dy = c2[1] - c1[1]
  const d = Math.hypot(dx, dy)
  const beta = Math.atan2(dy, dx)
  const th = Math.acos(THREE.MathUtils.clamp((r1 - r2) / d, -1, 1))
  const pts = []
  const arc = (c, r, a0, a1, k) => {
    for (let i = 0; i <= k; i++) {
      const a = a0 + ((a1 - a0) * i) / k
      pts.push(new THREE.Vector3(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), 0))
    }
  }
  const k1 = Math.round(n * 0.3)
  const k2 = Math.round(n * 0.3)
  arc(c2, r2, beta - th, beta + th - 0, k2) // far side of the big pulley (towards +beta)
  arc(c1, r1, beta + th, beta - th + Math.PI * 2, k1) // far side of the small pulley
  return pts
}

/** Moving flat belt between two pulleys. `speedRef` = belt surface speed (units/s). */
export function Belt({ c1, r1, c2, r2, z = 0, speedRef, opacityRef }) {
  const { geo, length, tex } = useMemo(() => {
    const pts = beltLoop(c1, r1 + 0.03, c2, r2 + 0.03)
    const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.05)
    const g = new THREE.TubeGeometry(curve, 220, 0.035, 4, true)
    g.scale(1, 1, 2.6) // flatten into a strap
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 8
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#20242a'
    ctx.fillRect(0, 0, 64, 8)
    ctx.fillStyle = '#3a4048'
    for (let i = 0; i < 64; i += 16) ctx.fillRect(i, 0, 6, 8)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    const len = curve.getLength()
    t.repeat.set(len * 6, 1)
    return { geo: g, length: len, tex: t }
  }, [c1, r1, c2, r2])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0.1, transparent: true }), [tex])
  useEffect(() => () => (geo.dispose(), tex.dispose(), mat.dispose()), [geo, tex, mat])
  useFrame((_, dt) => {
    tex.offset.x -= ((speedRef?.current ?? 1) * Math.min(dt, 0.05) * tex.repeat.x) / length
    if (opacityRef) {
      mat.opacity = opacityRef.current
      mat.visible = opacityRef.current > 0.02
    }
  })
  return <mesh geometry={geo} material={mat} position={[0, 0, z]} />
}

const PHASE = [0, Math.PI, Math.PI, 0] // inline-4 crank throws (firing order 1-3-4-2)

/**
 * Inline four-cylinder crank train with exact slider-crank kinematics per cylinder:
 * y = r·cos(θ+φ) + √(L² − r²·sin²(θ+φ)). Crank axis = local z. `angleRef` = crank angle (rad).
 */
export function InlineFour({ materials, angleRef, explodeRef, exhaustMat, r = 0.22, L = 0.72, pitch = 0.62, hi = true, flywheelRef }) {
  const crank = useRef()
  const rods = useRef([])
  const pistons = useRef([])
  const block = useRef()
  const seg = hi ? 28 : 12
  const zs = PHASE.map((_, i) => -i * pitch)
  useFrame(() => {
    const th = angleRef.current
    const e = explodeRef?.current ?? 0
    crank.current.rotation.z = -th
    PHASE.forEach((ph, i) => {
      const a = th + ph
      const px = r * Math.sin(a)
      const py = r * Math.cos(a)
      const yp = py + Math.sqrt(L * L - px * px)
      const rod = rods.current[i]
      const pis = pistons.current[i]
      if (rod) {
        rod.position.set(px / 2, (py + yp) / 2 + e * 0.6, zs[i])
        rod.rotation.z = Math.atan2(px, yp - py)
      }
      if (pis) pis.position.set(0, yp + 0.12 + e * 1.3, zs[i])
    })
    if (block.current) block.current.position.y = e * 2.1
    if (flywheelRef?.current) flywheelRef.current.rotation.z = -th
  })
  const cylY = r + L + 0.12
  return (
    <group>
      {/* crankshaft: journals, webs and pins */}
      <group ref={crank}>
        <mesh material={materials.steel} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -1.5 * pitch]}>
          <cylinderGeometry args={[0.07, 0.07, 4 * pitch + 0.9, seg / 2]} />
        </mesh>
        {PHASE.map((ph, i) => (
          <group key={i} position={[0, 0, zs[i]]} rotation={[0, 0, -ph]}>
            {[-0.13, 0.13].map((dz) => (
              <mesh key={dz} material={materials.dark} position={[0, r * 0.45, dz]}>
                <boxGeometry args={[0.26, r * 1.9, 0.07]} />
              </mesh>
            ))}
            <mesh material={materials.brass} position={[0, r, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.055, 0.055, 0.26, seg / 2]} />
            </mesh>
            {/* counterweight */}
            <mesh material={materials.brushed} position={[0, -r * 0.75, 0]}>
              <boxGeometry args={[0.34, 0.16, 0.24]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* connecting rods + pistons */}
      {PHASE.map((_, i) => (
        <group key={i}>
          <group ref={(el) => (rods.current[i] = el)}>
            <mesh material={materials.steel}>
              <boxGeometry args={[0.07, L, 0.06]} />
            </mesh>
            <mesh material={materials.steel} position={[0, -L / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.075, 0.025, 6, seg]} />
            </mesh>
          </group>
          <group ref={(el) => (pistons.current[i] = el)}>
            <mesh material={materials.steel}>
              <cylinderGeometry args={[0.2, 0.2, 0.26, seg]} />
            </mesh>
            <mesh material={materials.hot} position={[0, 0.135, 0]}>
              <cylinderGeometry args={[0.19, 0.2, 0.02, seg]} />
            </mesh>
          </group>
        </group>
      ))}
      {/* cylinder block (see-through sleeves) + head + exhaust manifold */}
      <group ref={block}>
        {zs.map((z) => (
          <group key={z} position={[0, cylY - 0.05, z]}>
            <mesh material={materials.glass}>
              <cylinderGeometry args={[0.23, 0.23, 0.78, seg, 1, true]} />
            </mesh>
            <mesh material={materials.dark} position={[0, 0.41, 0]}>
              <cylinderGeometry args={[0.27, 0.27, 0.06, 6]} />
            </mesh>
            {/* exhaust runner */}
            <mesh material={exhaustMat} position={[0.3, 0.3, 0]} rotation={[0, 0, -0.9]}>
              <cylinderGeometry args={[0.055, 0.055, 0.36, 10]} />
            </mesh>
          </group>
        ))}
        <mesh material={materials.dark} position={[0, cylY + 0.42, -1.5 * pitch]}>
          <boxGeometry args={[0.62, 0.14, 4 * pitch + 0.3]} />
        </mesh>
        {/* collector + stack */}
        <mesh material={exhaustMat} position={[0.46, cylY + 0.25, -1.5 * pitch]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.075, 0.075, 4 * pitch, 12]} />
        </mesh>
        <mesh material={exhaustMat} position={[0.46, cylY + 0.8, -3 * pitch - 0.05]}>
          <cylinderGeometry args={[0.08, 0.095, 1.1, 12]} />
        </mesh>
      </group>
    </group>
  )
}

/** Bed plate under a machine. */
export function BedPlate({ size = [3, 0.16, 2], materials, ...props }) {
  return (
    <mesh material={materials.black} {...props}>
      <boxGeometry args={size} />
    </mesh>
  )
}
