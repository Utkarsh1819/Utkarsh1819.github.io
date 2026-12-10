import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { bus } from '../../lib/machineBus'
import { getMaterials } from '../materials'
import StudioLights from '../StudioLights'
import LeaderLabel from '../LeaderLabel'

const BALLS = 9
const PITCH_R = 1.05
const BALL_R = 0.26
const lerp = THREE.MathUtils.lerp
const easeOut = (t) => 1 - Math.pow(1 - t, 3)

/** Race ring: rectangle section (radius × axial) with a circular ball groove on the rolling face. */
function race(rIn, rOut, width, groove, outer, seg) {
  const w = width / 2
  const gw = groove * 0.95
  const face = (y) => (Math.abs(y) < gw ? Math.sqrt(gw * gw - y * y) * 0.55 : 0)
  const pts = []
  const N = 18
  if (outer) {
    // rolling face is the inner radius; the groove cuts outwards
    pts.push([rOut, -w], [rOut, w])
    for (let k = 0; k <= N; k++) {
      const y = w - (2 * w * k) / N
      pts.push([rIn + face(y), y])
    }
    pts.push([rOut, -w])
  } else {
    // rolling face is the outer radius; the groove cuts inwards
    pts.push([rIn, w], [rIn, -w])
    for (let k = 0; k <= N; k++) {
      const y = -w + (2 * w * k) / N
      pts.push([rOut - face(y), y])
    }
    pts.push([rIn, w])
  }
  const geo = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg)
  geo.rotateX(Math.PI / 2) // bearing axis → z
  geo.computeVertexNormals()
  return geo
}

/** Deep-groove ball bearing that assembles itself as the About section scrolls in. */
export default function BearingScene({ progressRef, detail = 'high' }) {
  const m = getMaterials()
  const hi = detail === 'high'
  const seg = hi ? 64 : 28
  const geos = useMemo(
    () => ({
      outer: race(PITCH_R + 0.2, PITCH_R + 0.55, 0.5, BALL_R, true, seg),
      inner: race(PITCH_R - 0.55, PITCH_R - 0.2, 0.5, BALL_R, false, seg),
      ball: new THREE.SphereGeometry(BALL_R, hi ? 24 : 12, hi ? 16 : 8),
    }),
    [seg, hi],
  )
  useEffect(() => () => Object.values(geos).forEach((g) => g.dispose()), [geos])
  const cageMat = m.brass
  const raceMats = useMemo(() => {
    const a = m.steel.clone()
    const b = m.brushed.clone()
    a.side = b.side = THREE.DoubleSide
    return { a, b }
  }, [m])
  useEffect(() => () => (raceMats.a.dispose(), raceMats.b.dispose()), [raceMats])
  const outer = useRef()
  const inner = useRef()
  const cage = useRef()
  const balls = useRef()
  const rig = useRef()
  const asm = useRef(0)
  const spin = useRef(0)
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const qn = useMemo(() => new THREE.Quaternion(), [])
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), [])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    asm.current = lerp(asm.current, progressRef?.current ?? 1, 0.08)
    const a = easeOut(asm.current)
    const ex = 1 - a
    spin.current += dt * (0.4 + a * 1.6) * bus.speed
    outer.current.position.z = 1.9 * ex
    inner.current.position.z = -1.9 * ex
    inner.current.rotation.z = spin.current
    cage.current.position.z = 0.95 * ex
    cage.current.rotation.z = spin.current * 0.42
    for (let i = 0; i < BALLS; i++) {
      const ang = (i / BALLS) * Math.PI * 2 + spin.current * 0.42
      const r = PITCH_R + ex * 0.9
      p.set(Math.cos(ang) * r, Math.sin(ang) * r, ex * (i % 2 ? 0.5 : -0.5))
      balls.current.setMatrixAt(i, m4.compose(p, qn, one))
    }
    balls.current.instanceMatrix.needsUpdate = true
    rig.current.rotation.y = lerp(-0.9, -0.55, a) + bus.cursor.nx * 0.15
    rig.current.rotation.x = lerp(0.55, 0.35, a) + bus.cursor.ny * 0.1
  })

  const fade = () => THREE.MathUtils.smoothstep(1 - asm.current, 0.15, 0.6)
  return (
    <>
      <StudioLights />
      <group ref={rig}>
        <mesh ref={outer} geometry={geos.outer} material={raceMats.a}>
          <LeaderLabel position={[PITCH_R + 0.55, 0.2, 0]} at={[96, 14]} title="OUTER RACE" sub="52100 BEARING STEEL" opacity={fade} />
        </mesh>
        <mesh ref={inner} geometry={geos.inner} material={raceMats.b}>
          <LeaderLabel position={[-(PITCH_R - 0.4), -0.2, 0]} at={[4, 80]} title="INNER RACE" sub="Ø 25 BORE · k5" opacity={fade} />
        </mesh>
        <group ref={cage}>
          {[-0.09, 0.09].map((z) => (
            <mesh key={z} material={cageMat} position={[0, 0, z]}>
              <torusGeometry args={[PITCH_R, 0.035, 6, seg]} />
            </mesh>
          ))}
          <LeaderLabel position={[0, PITCH_R, 0.1]} at={[4, 14]} title="CAGE" sub="PRESSED BRASS" opacity={fade} />
        </group>
        <instancedMesh ref={balls} args={[geos.ball, m.steel, BALLS]} frustumCulled={false} />
        <group position={[PITCH_R * 0.7, -PITCH_R * 0.7, 0]}>
          <LeaderLabel position={[0, 0, 0]} at={[96, 82]} title={`BALLS × ${BALLS}`} sub="Ø 7.94 · G10" opacity={fade} />
        </group>
      </group>
    </>
  )
}
