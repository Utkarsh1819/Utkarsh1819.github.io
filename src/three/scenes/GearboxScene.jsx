import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { bus } from '../../lib/machineBus'
import { gearGeometry } from '../gearGeometry'
import { getMaterials } from '../materials'
import { usePerf } from '../../lib/PerfContext'
import StudioLights from '../StudioLights'
import ScreenLabel from '../ScreenLabel'

const MOD = 0.06
const C = 1.5 // centre distance between layshaft and main shaft
const PAIRS = [
  [30, 20],
  [28, 22],
  [25, 25],
  [22, 28],
  [20, 30],
  [18, 32],
] // [layshaft N, main-shaft N] — every pair meshes at the same centre distance
const SPACING = 0.78
const SLIDE = 0.34

/**
 * Sliding-mesh gearbox: one stage per skill category. The layshaft always turns; hovering a
 * category slides that stage's gear along the splined main shaft into mesh (the shift fork
 * moves with it) and the main shaft turns at that stage's ratio.
 */
export default function GearboxScene({ categories, active, onActive }) {
  const perf = usePerf()
  const m = getMaterials()
  const detail = perf.tier === 'low' ? 'low' : 'high'
  const n = Math.min(categories.length, PAIRS.length)
  const x0 = (-(n - 1) * SPACING) / 2
  const glow = useMemo(() => {
    const g = m.warm.clone()
    g.emissiveIntensity = 1.1
    g.toneMapped = false
    return g
  }, [m])
  useEffect(() => () => glow.dispose(), [glow])
  const lay = useRef(0)
  const main = useRef(0)
  const layGears = useRef([])
  const mainGears = useRef([])
  const slide = useRef(PAIRS.map(() => SLIDE))
  const fork = useRef()
  const mainShaft = useRef()
  const rig = useRef()
  const activeRef = useRef(active)
  activeRef.current = active

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const a = activeRef.current
    lay.current += dt * 1.4 * bus.speed
    for (let i = 0; i < n; i++) {
      const [NL, NM] = PAIRS[i]
      const target = i === a ? 0 : SLIDE
      slide.current[i] += (target - slide.current[i]) * 0.14
      const lg = layGears.current[i]
      const mg = mainGears.current[i]
      if (lg) lg.rotation.z = Math.PI / 2 + lay.current
      if (mg) {
        mg.position.x = x0 + i * SPACING + slide.current[i]
        if (i === a) main.current = -lay.current * (NL / NM)
        mg.rotation.z = -Math.PI / 2 + Math.PI / NM + main.current
        mg.children[0].material = i === a ? glow : i % 2 ? m.steel : m.brushed
      }
    }
    if (mainShaft.current) mainShaft.current.rotation.x = main.current
    if (fork.current) {
      const fx = a >= 0 ? x0 + a * SPACING : x0 + ((n - 1) * SPACING) / 2
      fork.current.position.x += (fx - fork.current.position.x) * 0.16
    }
    rig.current.rotation.y += (-0.78 + bus.cursor.nx * 0.12 - rig.current.rotation.y) * 0.06
  })

  return (
    <>
      <StudioLights />
      <group ref={rig} rotation={[0.38, -0.78, 0]} scale={0.9}>
        {/* layshaft (bottom) + main shaft (top) */}
        <mesh material={m.dark} position={[0, -C / 2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, n * SPACING + 1.2, 12]} />
        </mesh>
        <mesh ref={mainShaft} material={m.steel} position={[0, C / 2, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, n * SPACING + 1.4, 6]} />
        </mesh>
        {Array.from({ length: n }, (_, i) => {
          const [NL, NM] = PAIRS[i]
          const x = x0 + i * SPACING
          return (
            <group key={i}>
              <group ref={(el) => (layGears.current[i] = el)} position={[x, -C / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
                <mesh geometry={gearGeometry(NL, MOD, 0.16, { detail, holes: false })} material={m.dark} />
              </group>
              <group
                ref={(el) => (mainGears.current[i] = el)}
                position={[x + SLIDE, C / 2, 0]}
                rotation={[0, Math.PI / 2, 0]}
                onPointerOver={(e) => (e.stopPropagation(), onActive?.(i))}
                onPointerOut={() => onActive?.(-1)}
              >
                <mesh geometry={gearGeometry(NM, MOD, 0.16, { detail, holes: false })} material={m.brushed} />
              </group>
              <ScreenLabel
                position={[x, -C / 2 - 1.05, 0]}
                lines={[{ text: categories[i].code }]}
                className={`label-mono rounded-sm border px-1.5 py-0.5 text-[0.55rem] whitespace-nowrap ${i === active ? 'border-accent bg-accent text-on-accent' : 'border-line bg-bg/70 text-fg'}`}
              />
            </group>
          )
        })}
        {/* shift fork riding on a rail above the main shaft */}
        <mesh material={m.black} position={[0, C / 2 + 1.25, -0.2]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, n * SPACING + 1, 8]} />
        </mesh>
        <group ref={fork} position={[0, C / 2 + 0.9, 0]}>
          <mesh material={m.warm} position={[0, 0.2, -0.2]}>
            <boxGeometry args={[0.14, 0.5, 0.14]} />
          </mesh>
          <mesh material={m.warm} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.34, 0.04, 6, 20, Math.PI]} />
          </mesh>
        </group>
        {/* housing (see-through) */}
        <mesh material={m.glass}>
          <boxGeometry args={[n * SPACING + 1.3, C + 2.6, 2.4]} />
        </mesh>
      </group>
    </>
  )
}
