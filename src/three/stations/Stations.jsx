import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { bus } from '../../lib/machineBus'
import { getMaterials } from '../materials'
import Piston from '../Piston'
import FrancisRunner from '../FrancisRunner'
import GearTrain from '../GearTrain'
import Steam from '../fx/Steam'
import Sparks from '../fx/Sparks'
import { ShadowBlob } from '../fx/Atmosphere'
import { fxState } from '../stage/slotRuntime'
import { useQuality } from '../stage/quality'
import { BedPlate, Flywheel } from './parts'

/** stations are culled by the camera rig (wrapper group visibility) → skip their per-frame work */
const live = (ref) => !!ref.current?.parent?.visible

function stripeTexture(a = '#1d2126', b = '#2c3239', n = 4) {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 4
  const g = c.getContext('2d')
  g.fillStyle = a
  g.fillRect(0, 0, 64, 4)
  g.fillStyle = b
  for (let i = 0; i < 64; i += 64 / n) g.fillRect(i, 0, 64 / n / 2, 4)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/* ── 1 · twin-cylinder steam engine with a big flywheel and exhaust steam ── */
export function EngineStation(props) {
  const materials = getMaterials()
  const q = useQuality()
  const g = useRef()
  const a1 = useRef(0)
  const a2 = useRef(Math.PI / 2)
  const fly = useRef()
  const rate = useRef(0.6)
  const tops = useMemo(() => [[-1.6, 3.3, 0.25], [1.6, 3.3, 0.25]], [])
  useFrame((_, dt) => {
    if (!live(g)) return
    const w = Math.min(dt, 0.05) * 1.1 * bus.speed
    a1.current += w
    a2.current += w
    if (fly.current) fly.current.rotation.z = -a1.current
    rate.current = 0.4 + Math.min(bus.boost, 2) * 0.3
  })
  return (
    <group ref={g} {...props}>
      <ShadowBlob position={[0, -2.58, 0]} scale={[9, 5]} />
      <BedPlate size={[6.2, 0.3, 2.4]} materials={materials} position={[0, -2.45, 0]} />
      <group position={[-1.6, -1.6, 0]} scale={2}>
        <Piston materials={materials} angleRef={a1} detail="low" />
      </group>
      <group position={[1.6, -1.6, 0]} scale={2}>
        <Piston materials={materials} angleRef={a2} detail="low" />
      </group>
      <mesh material={materials.steel} rotation={[0, Math.PI / 2, 0]} position={[0, -1.6, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 7, 12]} />
      </mesh>
      <group position={[3.6, -1.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <Flywheel ref={fly} radius={1.6} width={0.3} spokes={8} materials={materials} hi={false} />
      </group>
      <Steam origins={tops} count={Math.round(80 * q.particles) + 20} rateRef={rate} size={420} scale={1.4} opacity={0.28} />
    </group>
  )
}

/* ── 2 · conveyor line with crates, rollers and a reduction gearbox ── */
export function ConveyorStation(props) {
  const materials = getMaterials()
  const g = useRef()
  const crates = useRef()
  const rollers = useRef()
  const drive = useRef(0)
  const tex = useMemo(() => stripeTexture(), [])
  useEffect(() => () => tex.dispose(), [tex])
  const N_CRATES = 7
  const N_ROLL = 18
  const LEN = 10
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const qt = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const offset = useRef(0)
  useFrame((_, dt) => {
    if (!live(g)) return
    const v = Math.min(dt, 0.05) * 0.9 * bus.speed
    offset.current = (offset.current + v) % LEN
    drive.current += v / 0.18
    tex.offset.x -= v / 2.5
    for (let i = 0; i < N_CRATES; i++) {
      const x = ((i / N_CRATES) * LEN + offset.current) % LEN - LEN / 2
      p.set(x, -0.95, 0)
      qt.setFromEuler(e.set(0, i * 0.4, 0))
      crates.current.setMatrixAt(i, m4.compose(p, qt, one))
    }
    crates.current.instanceMatrix.needsUpdate = true
    for (let i = 0; i < N_ROLL; i++) {
      p.set(-LEN / 2 + (i / (N_ROLL - 1)) * LEN, -1.55, 0)
      qt.setFromEuler(e.set(Math.PI / 2, 0, -drive.current))
      rollers.current.setMatrixAt(i, m4.compose(p, qt, one))
    }
    rollers.current.instanceMatrix.needsUpdate = true
  })
  const spec = useMemo(() => [{ teeth: 24 }, { teeth: 12, angle: -20 }], [])
  return (
    <group ref={g} {...props}>
      <ShadowBlob position={[0, -2.58, 0]} scale={[12, 4]} />
      <mesh position={[0, -1.36, 0]}>
        <boxGeometry args={[LEN + 0.4, 0.06, 1.4]} />
        <meshStandardMaterial map={tex} roughness={0.85} metalness={0.1} />
      </mesh>
      <BedPlate size={[LEN + 0.6, 0.12, 1.7]} materials={materials} position={[0, -1.75, 0]} />
      {[-4.6, 0, 4.6].map((x) => (
        <BedPlate key={x} size={[0.18, 0.9, 1.4]} materials={materials} position={[x, -2.2, 0]} />
      ))}
      <instancedMesh ref={crates} args={[null, null, N_CRATES]} material={materials.brushed} frustumCulled={false}>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
      </instancedMesh>
      <instancedMesh ref={rollers} args={[null, null, N_ROLL]} material={materials.steel} frustumCulled={false}>
        <cylinderGeometry args={[0.12, 0.12, 1.5, 10]} />
      </instancedMesh>
      <group position={[-LEN / 2 - 1.2, -0.6, 0.2]}>
        <BedPlate size={[2.2, 2.2, 1]} materials={materials} position={[0, 0, -0.6]} />
        <GearTrain spec={spec} m={0.08} depth={0.25} materials={materials} angleRef={drive} animate={false} detail="low" />
      </group>
    </group>
  )
}

/* ── spiral casing (cut away on top so the runner is visible) ── */
function spiralCasing(hi) {
  const segU = hi ? 120 : 60
  const segV = hi ? 24 : 12
  const turns = 0.92
  const pos = []
  const idx = []
  const N = new THREE.Vector3()
  const B = new THREE.Vector3(0, 1, 0)
  for (let i = 0; i <= segU; i++) {
    const u = i / segU
    const phi = u * Math.PI * 2 * turns
    const R = 3.0 - 1.1 * u
    const rad = 0.95 - 0.6 * u
    const c = new THREE.Vector3(R * Math.cos(phi), 0, R * Math.sin(phi))
    N.set(Math.cos(phi), 0, Math.sin(phi))
    for (let j = 0; j <= segV; j++) {
      const a = THREE.MathUtils.lerp(Math.PI * 0.72, Math.PI * 2.28, j / segV) // top quarter removed
      pos.push(c.x + rad * (Math.cos(a) * N.x), c.y + rad * Math.sin(a), c.z + rad * (Math.cos(a) * N.z))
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

const waterVert = /* glsl */ `
attribute float aSeed; attribute float aA0; attribute float aH;
uniform float uTime; uniform float uSize;
varying float vS;
vec3 flowPoint(float s, float a0, float h){
  if (s < 0.5) { float k = s / 0.5; float r = 2.9 - 1.5 * k; float a = a0 - k * 2.6; return vec3(r * cos(a), h * 0.55, r * sin(a)); }
  if (s < 0.72) { float k = (s - 0.5) / 0.22; float r = 1.4 - 0.8 * k; float a = a0 - 2.6 - k * 1.3; return vec3(r * cos(a), h * 0.3 - 0.9 * k * k, r * sin(a)); }
  float k = (s - 0.72) / 0.28; float r = 0.6 - 0.2 * k; float a = a0 - 3.9 - k * 0.8; return vec3(r * cos(a), -0.9 - 2.2 * k, r * sin(a));
}
void main(){
  float s = fract(aSeed + uTime * 0.16);
  vec3 p = flowPoint(s, aA0, aH);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize / -mv.z;
  vS = s;
}`
const waterFrag = /* glsl */ `
varying float vS;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.1, d) * (0.55 + 0.45 * sin(vS * 40.0));
  gl_FragColor = vec4(0.35, 0.78, 1.0, a);
}`

/** Water flowing along the casing → guide vanes → runner → draft tube (GPU spline, instanced points). */
export function WaterFlow({ count = 600, size = 60, speedRef }) {
  const { geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: count }, () => Math.random()), 1))
    g.setAttribute('aA0', new THREE.BufferAttribute(Float32Array.from({ length: count }, () => Math.random() * Math.PI * 2), 1))
    g.setAttribute('aH', new THREE.BufferAttribute(Float32Array.from({ length: count }, () => Math.random() - 0.5), 1))
    const m = new THREE.ShaderMaterial({
      vertexShader: waterVert,
      fragmentShader: waterFrag,
      uniforms: { uTime: { value: 0 }, uSize: { value: size } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geo: g, mat: m }
  }, [count, size])
  useEffect(() => () => (geo.dispose(), mat.dispose()), [geo, mat])
  useFrame((_, dt) => (mat.uniforms.uTime.value += Math.min(dt, 0.05) * (speedRef ? speedRef.current : 1)))
  return <points geometry={geo} material={mat} frustumCulled={false} />
}

/** Spiral casing + stay/wicket gates + runner + generator — used in the turbine hall and the Experience slot. */
export function TurbineAssembly({ hi = true, particles = 600, speedRef, gateRef, generatorRef }) {
  const materials = getMaterials()
  const casing = useMemo(() => spiralCasing(hi), [hi])
  const casingMat = useMemo(() => {
    const m = materials.dark.clone()
    m.side = THREE.DoubleSide
    return m
  }, [materials])
  useEffect(() => () => (casing.dispose(), casingMat.dispose()), [casing, casingMat])
  const gates = useRef()
  const gen = useRef()
  const local = useRef(1)
  const speed = speedRef ?? local
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const qt = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), [])
  const N_GATES = 20
  useFrame((st) => {
    const open = gateRef ? gateRef.current : 0.5 + 0.25 * Math.sin(st.clock.elapsedTime * 0.6)
    for (let i = 0; i < N_GATES; i++) {
      const a = (i / N_GATES) * Math.PI * 2
      p.set(1.45 * Math.cos(a), 0, 1.45 * Math.sin(a))
      qt.setFromEuler(e.set(0, -a + 0.4 + open * 0.9, 0))
      gates.current.setMatrixAt(i, m4.compose(p, qt, one))
    }
    gates.current.instanceMatrix.needsUpdate = true
    if (gen.current) gen.current.rotation.y -= 0.02 * speed.current
    if (generatorRef) generatorRef.current = speed.current
  })
  return (
    <group>
      <mesh geometry={casing} material={casingMat} />
      <instancedMesh ref={gates} args={[null, null, N_GATES]} material={materials.brushed} frustumCulled={false}>
        <boxGeometry args={[0.42, 0.5, 0.05]} />
      </instancedMesh>
      <group position={[0, 0.1, 0]} scale={1.15}>
        <FrancisRunner materials={materials} detail={hi ? 'high' : 'low'} particles={0} speedRef={speed} />
      </group>
      {/* draft tube */}
      <mesh material={materials.glass} position={[0, -2.0, 0]}>
        <cylinderGeometry args={[0.7, 1.0, 2.4, hi ? 32 : 14, 1, true]} />
      </mesh>
      {/* generator on the shaft */}
      <mesh material={materials.steel} position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 2.6, 14]} />
      </mesh>
      <group ref={gen} position={[0, 3.4, 0]}>
        <mesh material={materials.brushed}>
          <cylinderGeometry args={[1.3, 1.3, 1.0, hi ? 40 : 16]} />
        </mesh>
        {Array.from({ length: 12 }, (_, i) => (
          <mesh key={i} material={materials.dark} rotation={[0, (i / 12) * Math.PI * 2, 0]} position={[0, 0, 0]}>
            <boxGeometry args={[2.8, 0.9, 0.08]} />
          </mesh>
        ))}
        <mesh material={materials.hot} position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.04, 20]} />
        </mesh>
      </group>
      {particles > 0 && <WaterFlow count={particles} speedRef={speed} />}
    </group>
  )
}

/* ── 3 · turbine hall ── */
export function TurbineStation(props) {
  const q = useQuality()
  const g = useRef()
  const speed = useRef(1)
  useFrame(() => {
    if (live(g)) speed.current = 0.8 * bus.speed
  })
  return (
    <group ref={g} {...props}>
      <ShadowBlob position={[0, -2.58, 0]} scale={[9, 7]} />
      <group position={[0.5, -0.4, -1]} rotation={[0.18, 0.3, 0]}>
        <TurbineAssembly hi={q.tier !== 'low'} particles={Math.round(700 * q.particles)} speedRef={speed} />
      </group>
    </group>
  )
}

/* ── 4 · heat-sink test bench (heat shimmer rises above it) ── */
export function BenchStation(props) {
  const materials = getMaterials()
  const g = useRef()
  const fins = useRef()
  const fan = useRef()
  const shimmerBox = useMemo(() => new THREE.Box3(), [])
  const c = useMemo(() => new THREE.Vector3(), [])
  const anchor = useRef()
  const N_FIN = 13
  useEffect(() => {
    const m4 = new THREE.Matrix4()
    for (let i = 0; i < N_FIN; i++) fins.current.setMatrixAt(i, m4.makeTranslation(0, 0, -1.2 + (i / (N_FIN - 1)) * 2.4))
    fins.current.instanceMatrix.needsUpdate = true
    return () => {
      fxState.shimmer.strength = 0
      fxState.shimmer.box = null
    }
  }, [])
  useFrame((st, dt) => {
    if (!live(g)) {
      if (fxState.shimmer.box === shimmerBox) fxState.shimmer.strength = 0
      return
    }
    if (fan.current) fan.current.rotation.x += Math.min(dt, 0.05) * 9 * bus.speed
    // shimmer zone: a box rising above the fins, in world space
    anchor.current.updateWorldMatrix(true, false)
    c.setFromMatrixPosition(anchor.current.matrixWorld)
    shimmerBox.min.set(c.x - 2.2, c.y, c.z - 1.6)
    shimmerBox.max.set(c.x + 2.2, c.y + 3.2, c.z + 1.6)
    fxState.shimmer.box = shimmerBox
    const d = st.camera.position.distanceTo(c)
    fxState.shimmer.strength = THREE.MathUtils.clamp(1.4 - d / 18, 0, 1)
  })
  return (
    <group ref={g} {...props}>
      <ShadowBlob position={[0, -2.58, 0]} scale={[9, 5]} />
      {/* table */}
      <BedPlate size={[7, 0.16, 3.4]} materials={materials} position={[0, -1.2, 0]} />
      {[[-3.2, -1.5], [3.2, -1.5], [-3.2, 1.5], [3.2, 1.5]].map(([x, z]) => (
        <BedPlate key={`${x}${z}`} size={[0.14, 1.3, 0.14]} materials={materials} position={[x, -1.9, z]} />
      ))}
      {/* heat sink: base + instanced plate fins + heater */}
      <group position={[0.4, -1.05, 0]}>
        <mesh material={materials.brushed} position={[0, 0.08, 0]}>
          <boxGeometry args={[3.2, 0.16, 2.6]} />
        </mesh>
        <instancedMesh ref={fins} args={[null, null, N_FIN]} material={materials.steel} position={[0, 0.75, 0]}>
          <boxGeometry args={[3.0, 1.2, 0.05]} />
        </instancedMesh>
        <mesh position={[0, -0.04, 0]}>
          <boxGeometry args={[1.4, 0.08, 1.2]} />
          <meshStandardMaterial color="#ff5a00" emissive="#ff3d00" emissiveIntensity={2.2} toneMapped={false} />
        </mesh>
        <group ref={anchor} position={[0, 1.4, 0]} />
      </group>
      {/* axial fan blowing along +x */}
      <group position={[-2.4, -0.3, 0]}>
        <mesh material={materials.dark} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.9, 0.08, 8, 32]} />
        </mesh>
        <group ref={fan}>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} material={materials.brushed} rotation={[(i / 7) * Math.PI * 2, 0, 0]} position={[0, 0, 0]}>
              <boxGeometry args={[0.04, 0.8, 0.26]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}

/* ── 5 · rotor test rig ── */
export function RotorStation(props) {
  const materials = getMaterials()
  const g = useRef()
  const shaft = useRef()
  const beacon = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ff6b1a', emissive: '#ff4d00', emissiveIntensity: 0, toneMapped: false }), [])
  useEffect(() => () => beacon.dispose(), [beacon])
  useFrame((st, dt) => {
    if (!live(g)) return
    shaft.current.rotation.x += Math.min(dt, 0.05) * 6 * bus.speed
    beacon.emissiveIntensity = Math.sin(st.clock.elapsedTime * 6) > 0.2 ? 3 : 0.2
  })
  return (
    <group ref={g} {...props}>
      <ShadowBlob position={[0, -2.58, 0]} scale={[11, 4]} />
      <BedPlate size={[9, 0.3, 1.6]} materials={materials} position={[0, -2.4, 0]} />
      {[-2.4, 2.4].map((x) => (
        <BedPlate key={x} size={[0.5, 1.6, 0.8]} materials={materials} position={[x, -1.5, 0]} />
      ))}
      <group ref={shaft} position={[0, -0.6, 0]}>
        <mesh material={materials.steel} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 8, 14]} />
        </mesh>
        {[-1.2, 0, 1.2].map((x, i) => (
          <group key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh material={i === 1 ? materials.warm : materials.brushed}>
              <cylinderGeometry args={[i === 1 ? 0.95 : 0.75, i === 1 ? 0.95 : 0.75, 0.16, 32]} />
            </mesh>
            <mesh material={materials.dark} position={[0, 0.09, 0.5]}>
              <boxGeometry args={[0.1, 0.04, 0.2]} />
            </mesh>
          </group>
        ))}
      </group>
      <BedPlate size={[1.4, 1.2, 1.2]} materials={materials} position={[-4.4, -1.6, 0]} />
      <mesh material={beacon} position={[-4.4, -0.75, 0]}>
        <sphereGeometry args={[0.18, 16, 12]} />
      </mesh>
    </group>
  )
}

/* ── 6 · control room — lights go green after a message is sent ── */
export function ControlStation(props) {
  const materials = getMaterials()
  const q = useQuality()
  const g = useRef()
  const leds = useRef()
  const lamp = useMemo(() => new THREE.MeshStandardMaterial({ color: '#38e07b', emissive: '#38e07b', emissiveIntensity: 0.3, toneMapped: false }), [])
  const burst = useRef(0)
  const COLS = 12
  const ROWS = 6
  const N = COLS * ROWS
  const col = useMemo(() => new THREE.Color(), [])
  const green = useMemo(() => new THREE.Color('#38e07b'), [])
  const amber = useMemo(() => new THREE.Color('#ffb020'), [])
  const cyan = useMemo(() => new THREE.Color('#3fb6ff'), [])
  const needles = useRef([])
  useEffect(() => {
    const m4 = new THREE.Matrix4()
    for (let i = 0; i < N; i++) {
      leds.current.setMatrixAt(i, m4.makeTranslation(-2.6 + (i % COLS) * 0.47, 0.2 + Math.floor(i / COLS) * 0.38, 0))
      leds.current.setColorAt(i, cyan)
    }
    leds.current.instanceMatrix.needsUpdate = true
    return () => lamp.dispose()
  }, [N, lamp, cyan])
  const frame = useRef(0)
  useFrame((st) => {
    if (!live(g)) return
    const t = st.clock.elapsedTime
    const s = bus.success
    burst.current = s
    if (frame.current++ % 4 === 0) {
      for (let i = 0; i < N; i++) {
        const on = Math.sin(t * (1 + (i % 5)) + i * 1.7) > 0.1
        col.copy(i % 3 ? cyan : amber).lerp(green, s).multiplyScalar(on ? 2.2 : 0.25)
        leds.current.setColorAt(i, col)
      }
      leds.current.instanceColor.needsUpdate = true
    }
    lamp.emissiveIntensity = 0.3 + s * 4
    needles.current.forEach((n, i) => n && (n.rotation.z = 1.2 - (0.5 + 0.4 * Math.sin(t * (0.7 + i * 0.3)) + s * 0.6) * 2))
  })
  return (
    <group ref={g} {...props}>
      <ShadowBlob position={[0, -2.58, 0]} scale={[10, 4]} />
      <BedPlate size={[6.6, 3.4, 0.4]} materials={materials} position={[0, 0.6, -0.4]} />
      <BedPlate size={[6.6, 0.7, 1.4]} materials={materials} position={[0, -2.2, 0.4]} rotation={[-0.25, 0, 0]} />
      <instancedMesh ref={leds} args={[null, null, N]} position={[0, -0.2, -0.15]} frustumCulled={false}>
        <sphereGeometry args={[0.05, 10, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {[-2, 0, 2].map((x, i) => (
        <group key={x} position={[x, 1.75, -0.15]}>
          <mesh material={materials.black} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.06, 32]} />
          </mesh>
          <mesh material={materials.steel} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.42, 0.04, 8, 32]} />
          </mesh>
          <mesh ref={(el) => (needles.current[i] = el)} position={[0, 0, 0.05]}>
            <boxGeometry args={[0.03, 0.7, 0.02]} />
            <meshBasicMaterial color="#ff6b1a" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* signal tower */}
      <group position={[3.8, -0.6, 0]}>
        <mesh material={materials.dark} position={[0, -1, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 2, 8]} />
        </mesh>
        <mesh material={lamp} position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.5, 20]} />
        </mesh>
        <mesh material={materials.warm} position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.5, 20]} />
        </mesh>
      </group>
      <Sparks emitters={[[3.8, 0.4, 0], [-3, 2.2, 0], [0, 2.4, 0.2]]} count={Math.round(150 * q.particles) + 40} duty={0} burstRef={burst} color="#9dffbf" width={0.016} />
    </group>
  )
}
