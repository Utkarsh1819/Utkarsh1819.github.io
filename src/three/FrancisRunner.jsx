import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/** Build one curved Francis blade as a parametric surface. */
function bladeGeometry(segU, segV) {
  const pos = []
  const idx = []
  for (let i = 0; i <= segU; i++) {
    const u = i / segU
    for (let j = 0; j <= segV; j++) {
      const v = j / segV
      const r = THREE.MathUtils.lerp(1.02, 0.42 + 0.3 * v, u)
      const th = 1.05 * Math.pow(u, 1.25) + 0.12 * v * u
      const yC = 0.28 - 0.08 * u
      const yB = -0.02 - 0.62 * Math.pow(u, 1.4)
      const y = THREE.MathUtils.lerp(yC, yB, v)
      pos.push(r * Math.cos(th), y, r * Math.sin(th))
    }
  }
  for (let i = 0; i < segU; i++)
    for (let j = 0; j < segV; j++) {
      const a = i * (segV + 1) + j
      const b = a + segV + 1
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Water path: spiral casing → guide vanes → runner → draft tube. s ∈ [0,1). */
function flowPoint(s, a0, h, spin, out) {
  if (s < 0.5) {
    const k = s / 0.5
    const r = 2.1 - 1.05 * k
    const a = a0 - k * 2.4
    return out.set(r * Math.cos(a), 0.1 + h * 0.18, r * Math.sin(a))
  }
  if (s < 0.72) {
    const k = (s - 0.5) / 0.22
    const r = 1.05 - 0.55 * k
    const a = a0 - 2.4 - k * 1.2 - spin * 0.15
    return out.set(r * Math.cos(a), 0.1 - 0.75 * k * k + h * 0.1, r * Math.sin(a))
  }
  const k = (s - 0.72) / 0.28
  const r = 0.5 - 0.15 * k
  const a = a0 - 3.6 - k * 0.8
  return out.set(r * Math.cos(a), -0.65 - 1.6 * k, r * Math.sin(a))
}

export default function FrancisRunner({ materials, detail = 'high', animate = true, particles = 420, speedRef }) {
  const runner = useRef()
  const pts = useRef()
  const hi = detail === 'high'
  const blade = useMemo(() => bladeGeometry(hi ? 22 : 10, hi ? 8 : 4), [hi])
  const blades = 13
  const crown = useMemo(() => {
    const p = [
      [0.12, 0.62], [0.16, 0.44], [0.4, 0.38], [0.8, 0.33], [1.05, 0.3], [1.08, 0.22],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(p, hi ? 48 : 20)
  }, [hi])
  const band = useMemo(() => {
    const p = [[1.06, 0.02], [1.02, -0.2], [0.92, -0.45], [0.82, -0.68], [0.8, -0.74]].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(p, hi ? 48 : 20)
  }, [hi])
  const bandMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#8b949f', metalness: 1, roughness: 0.3, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
    [],
  )
  const bladeMat = useMemo(() => {
    const m = materials.steel.clone()
    m.side = THREE.DoubleSide
    return m
  }, [materials])

  const flow = useMemo(() => {
    const n = particles
    return {
      n,
      s: Float32Array.from({ length: n }, () => Math.random()),
      a0: Float32Array.from({ length: n }, () => Math.random() * Math.PI * 2),
      h: Float32Array.from({ length: n }, () => Math.random() - 0.5),
      pos: new Float32Array(n * 3),
      v: new THREE.Vector3(),
    }
  }, [particles])

  const spin = useRef(0)
  useFrame((_, dtRaw) => {
    const dt = animate ? Math.min(dtRaw, 0.05) : 0
    spin.current += dt * 1.6 * (speedRef ? speedRef.current : 1)
    runner.current.rotation.y = -spin.current
    if (!pts.current) return
    const f = flow
    for (let i = 0; i < f.n; i++) {
      f.s[i] = (f.s[i] + dt * 0.22) % 1
      flowPoint(f.s[i], f.a0[i], f.h[i], spin.current, f.v)
      f.pos[i * 3] = f.v.x
      f.pos[i * 3 + 1] = f.v.y
      f.pos[i * 3 + 2] = f.v.z
    }
    pts.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <group rotation={[0.42, 0, 0]}>
      <group ref={runner}>
        {Array.from({ length: blades }, (_, i) => (
          <mesh key={i} geometry={blade} material={bladeMat} rotation={[0, (i / blades) * Math.PI * 2, 0]} />
        ))}
        <mesh geometry={crown} material={materials.brushed} />
        <mesh geometry={band} material={bandMat} />
        <mesh material={materials.dark} position={[0, 1.2, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 1.3, hi ? 24 : 10]} />
        </mesh>
        <mesh material={materials.hot} position={[0, 0.66, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.05, hi ? 24 : 10]} />
        </mesh>
      </group>
      {/* stationary guide vanes */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2
        return (
          <mesh key={i} material={materials.dark} position={[1.42 * Math.cos(a), 0.12, 1.42 * Math.sin(a)]} rotation={[0, -a + 0.9, 0]}>
            <boxGeometry args={[0.32, 0.36, 0.03]} />
          </mesh>
        )
      })}
      {particles > 0 && <points ref={pts} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[flow.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#58c4ff" size={0.045} sizeAttenuation transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>}
    </group>
  )
}
