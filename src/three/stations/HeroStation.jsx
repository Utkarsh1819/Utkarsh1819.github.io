import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { resolveTrain } from '../../lib/gearMath'
import { bus } from '../../lib/machineBus'
import { site } from '../../data/portfolio'
import GearTrain from '../GearTrain'
import Turbine from '../Turbine'
import ScreenLabel from '../ScreenLabel'
import { getMaterials } from '../materials'
import Sparks from '../fx/Sparks'
import Steam from '../fx/Steam'
import { ShadowBlob } from '../fx/Atmosphere'
import { useQuality } from '../stage/quality'
import { Belt, BedPlate, Flywheel, InlineFour, Pulley } from './parts'

const M = 0.1
/* gear A (driven by the belt) · pinion B (turbine, 2:1) · idler C */
const SPEC = [
  { teeth: 28, depth: 0.32, ex: [0, 0, 0.3] },
  { teeth: 14, angle: -32, depth: 0.36, ex: [1.4, 0.9, 1.4] },
  { teeth: 20, angle: 205, parent: 0, depth: 0.34, ex: [-0.6, 1.4, 1.1] },
]
const TRAIN = resolveTrain(SPEC, M)
const [GA, GB] = TRAIN
const ENGINE = [-4.1, -1.55] // crank axis (x, y)
const R_FLY = 0.3 // flywheel pulley
const R_A = 0.55 // gear-A pulley
const BELT_Z = 0.78
const PITCH = 0.62
const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b)
const lerp = THREE.MathUtils.lerp

function Callout({ position, title, lines, explodeRef, align = 'left' }) {
  const all = useMemo(
    () => [{ text: title, className: 'label-mono text-[0.58rem] text-cyan' }, ...lines.map((t) => ({ text: t, className: 'font-mono text-[0.62rem] text-fg' }))],
    [title, lines],
  )
  return (
    <ScreenLabel
      position={position}
      lines={all}
      anchor={align === 'right' ? 'right' : 'left'}
      className={`rounded-sm border border-cyan/50 bg-bg/80 px-2 py-1 whitespace-nowrap ${align === 'right' ? 'text-right' : ''}`}
      opacity={() => smooth(0.35, 0.8, explodeRef.current) * (bus.heroProgress < 0.97 ? 1 : 0)}
    />
  )
}

function OptionalModel({ url }) {
  // Draco decoder is self-hosted in /public/draco; meshopt is bundled with drei
  const { scene } = useGLTF(url, '/draco/', true)
  return <primitive object={scene} />
}

/** Station 0 — the hero machine: I4 engine → flywheel → belt → gear train → turbine. */
export default function HeroStation(props) {
  const materials = getMaterials()
  const q = useQuality()
  const hi = q.tier !== 'low'
  const { viewport } = useThree()
  const rig = useRef()
  const crank = useRef(0)
  const angleA = useRef(0)
  const explode = useRef(0)
  const beltSpeed = useRef(0)
  const beltOpacity = useRef(1)
  const steamRate = useRef(0.3)
  const sparkDuty = useRef(0.2)
  const flywheel = useRef()
  const pulleyA = useRef()
  const turbine = useRef()
  const shaftB = useRef()
  const engine = useRef()
  const flyGroup = useRef()
  const drag = useRef({ x: 0, y: 0, active: false })
  const exhaustMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#3a3f46', metalness: 0.9, roughness: 0.45, emissive: '#ff4d00', emissiveIntensity: 0, toneMapped: false }),
    [],
  )
  useEffect(() => () => exhaustMat.dispose(), [exhaustMat])

  const meshPoint = useMemo(() => {
    const a = (GB.x - GA.x) / (GA.r + GB.r)
    const b = (-GB.y + GA.y) / (GA.r + GB.r)
    return [[GA.x + a * GA.r, -GA.y + b * GA.r, 0.3]]
  }, [])
  const stackTop = useMemo(() => [[ENGINE[0] + 0.46, ENGINE[1] + 0.22 + 0.72 + 0.12 + 1.35 + 0.1, -3 * PITCH - 0.05]], [])

  // drag-to-orbit (mouse only) on the hero section, with limits and spring-back
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return
    const hero = document.getElementById('hero')
    let down = null
    const onDown = (e) => {
      if (e.button !== 0 || e.target.closest('a,button,input,[role="button"],h1')) return
      down = { x: e.clientX, y: e.clientY, ox: drag.current.x, oy: drag.current.y }
      drag.current.active = true
    }
    const onMove = (e) => {
      if (!down) return
      drag.current.x = THREE.MathUtils.clamp(down.ox + (e.clientX - down.x) / 300, -0.6, 0.6)
      drag.current.y = THREE.MathUtils.clamp(down.oy + (e.clientY - down.y) / 400, -0.3, 0.25)
    }
    const onUp = () => {
      down = null
      drag.current.active = false
    }
    hero?.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    return () => {
      hero?.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    if (!rig.current.parent.parent?.visible) return
    const lvl = bus.engine.level
    // crank speed: idles slowly, "Start Engine" revs it up; scrolling adds a boost
    const w = (0.55 + 4.6 * lvl) * (1 + bus.boost * 0.6)
    crank.current += dt * w
    angleA.current = crank.current * (R_FLY / R_A)
    beltSpeed.current = w * R_FLY
    exhaustMat.emissiveIntensity = 0.15 + lvl * 3.2 + Math.sin(bus.time * 30) * 0.15 * lvl
    steamRate.current = 0.25 + lvl * 0.75
    sparkDuty.current = 0.12 + lvl * 0.55

    const p = bus.heroProgress
    const target = smooth(0.08, 0.42, p) * (1 - smooth(0.62, 0.92, p))
    explode.current = lerp(explode.current, target, 0.08)
    const e = explode.current
    beltOpacity.current = 1 - smooth(0.05, 0.35, e)

    if (turbine.current) {
      turbine.current.rotation.z = -THREE.MathUtils.degToRad(GB.offset) - GB.ratio * angleA.current
      turbine.current.position.set(GB.x + 1.4 * e, -GB.y + 0.9 * e, 0.75 + 2.6 * e)
    }
    if (shaftB.current) shaftB.current.position.set(GB.x + 1.4 * e, -GB.y + 0.9 * e, 0.45 + 1.4 * e)
    if (pulleyA.current) {
      pulleyA.current.rotation.z = -angleA.current
      pulleyA.current.position.z = BELT_Z + 1.2 * e
    }
    if (engine.current) engine.current.position.set(ENGINE[0] - 1.1 * e, ENGINE[1] + 0.2 * e, -0.3 * e)
    if (flyGroup.current) flyGroup.current.position.set(ENGINE[0] - 1.1 * e, ENGINE[1] + 0.2 * e, 0.42 + 1.6 * e)

    // composition: machine right of the copy on wide screens, below it on narrow ones
    const wide = viewport.aspect > 1.1
    const s = wide ? 0.82 : 0.62
    rig.current.scale.setScalar(lerp(rig.current.scale.x, s, 0.1))
    if (!drag.current.active) {
      drag.current.x *= 0.96
      drag.current.y *= 0.96
    }
    rig.current.rotation.y = lerp(rig.current.rotation.y, -0.5 + bus.cursor.nx * 0.12 + drag.current.x + e * 0.35, 0.06)
    rig.current.rotation.x = lerp(rig.current.rotation.x, -0.1 + bus.cursor.ny * 0.06 + drag.current.y + e * 0.12, 0.06)
  })

  return (
    <group {...props}>
      <ShadowBlob position={[-0.6, -2.58, -0.6]} scale={[10, 5]} />
      <group ref={rig} position={[1.0, 0.1, 0]}>
        {/* mounting plate behind the gear train */}
        <BedPlate size={[4.6, 3.6, 0.14]} materials={materials} position={[0.2, 0.2, -0.5]} />
        <BedPlate size={[3.2, 0.18, 3.2]} materials={materials} position={[ENGINE[0], -2.38, -0.9]} />
        <mesh material={materials.steel} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.3]}>
          <cylinderGeometry args={[0.09, 0.09, 1.2, 16]} />
        </mesh>
        <GearTrain spec={SPEC} m={M} materials={materials} angleRef={angleA} animate={false} explodeRef={explode} detail={hi ? 'high' : 'low'} />
        <Pulley ref={pulleyA} radius={R_A} materials={materials} position={[0, 0, BELT_Z]} />
        <mesh ref={shaftB} material={materials.steel} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.9, 12]} />
        </mesh>
        <Turbine ref={turbine} materials={materials} detail={hi ? 'high' : 'low'} scale={0.62} />

        <group ref={engine} position={[ENGINE[0], ENGINE[1], 0]}>
          <InlineFour materials={materials} angleRef={crank} explodeRef={explode} exhaustMat={exhaustMat} pitch={PITCH} hi={hi} />
        </group>
        <group ref={flyGroup} position={[ENGINE[0], ENGINE[1], 0.42]}>
          <Flywheel ref={flywheel} radius={0.7} materials={materials} hi={hi} />
          <FlySpin target={flywheel} angleRef={crank} />
          <Pulley radius={R_FLY} materials={materials} position={[0, 0, BELT_Z - 0.42]} rotationRef={crank} />
        </group>
        <Belt c1={ENGINE} r1={R_FLY} c2={[0, 0]} r2={R_A} z={BELT_Z} speedRef={beltSpeed} opacityRef={beltOpacity} />

        {site.heroModelUrl && (
          <Suspense fallback={null}>
            <OptionalModel url={site.heroModelUrl} />
          </Suspense>
        )}
        <Sparks emitters={meshPoint} count={Math.round(140 * q.particles) + 30} dutyRef={sparkDuty} width={0.014} />
        <Steam origins={stackTop} count={Math.round(70 * q.particles) + 16} rateRef={steamRate} size={260} scale={0.9} />

        {q.tier !== 'low' && (
          <>
            <Callout explodeRef={explode} position={[GA.x + 0.4, -GA.y + 1.8, 0.5]} title="GEAR A · BELT-DRIVEN" lines={['N = 28 · m = 2.0', 'Ø PCD 56.0']} />
            <Callout explodeRef={explode} position={[GB.x + 2.4, -GB.y + 1.6, 2.2]} title="PINION B → TURBINE" lines={['N = 14 · i = 2 : 1', '15 BLADES · Ø 142']} />
            <Callout explodeRef={explode} position={[ENGINE[0] - 1.3, ENGINE[1] + 3.3, -1]} title="INLINE-4 CRANK TRAIN" lines={['r = 22 · L = 72', 'THROWS 0°/180°/180°/0°']} align="right" />
            <Callout explodeRef={explode} position={[ENGINE[0] - 2.0, ENGINE[1] - 0.5, 2.2]} title="FLYWHEEL + BELT" lines={['Ø 140 · i = 0.55 : 0.30', 'FLAT BELT · OPEN DRIVE']} align="right" />
          </>
        )}
      </group>
    </group>
  )
}

function FlySpin({ target, angleRef }) {
  useFrame(() => {
    if (target.current) target.current.rotation.z = -angleRef.current
  })
  return null
}
