import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bus } from '../../lib/machineBus'
import { ScrollTrigger } from '../../lib/smoothScroll'
import { projects } from '../../data/portfolio'
import { gearGeometry } from '../gearGeometry'
import { getMaterials } from '../materials'
import { DustMotes, LightShafts } from '../fx/Atmosphere'
import Sparks from '../fx/Sparks'
import HeroStation from '../stations/HeroStation'
import { BenchStation, ConveyorStation, ControlStation, EngineStation, RotorStation, TurbineStation } from '../stations/Stations'
import { useQuality } from './quality'

const GAP = 18
const S = (i) => [0, 0, -i * GAP]
const N_STATIONS = 7

/* where the camera sits for each station (offsets from the station origin) */
const POSES = [
  { pos: [-2.4, 0.9, 11], look: [-2.4, 0, 0] }, // hero machine on the right of the copy
  { pos: [-3.5, 1.4, 10], look: [-1.5, -0.3, 0] }, // steam engine
  { pos: [2.5, 1.8, 10.5], look: [0.5, -0.6, 0] }, // conveyor
  { pos: [-3, 2.6, 10], look: [-0.5, 0, -1] }, // turbine hall
  { pos: [3, 2.4, 8.5], look: [0.6, -0.6, 0] }, // heat-sink bench
  { pos: [-3, 1.2, 9.5], look: [-0.5, -0.6, 0] }, // rotor rig
  { pos: [0, 0.6, 9], look: [0, 0.3, 0] }, // control room
]

/* page anchors → station index (fractions = between stations, in the corridor) */
function anchorList() {
  const vh = window.innerHeight
  const top = (id) => {
    const el = document.getElementById(id)
    return el ? el.getBoundingClientRect().top + window.scrollY : null
  }
  const hero = document.getElementById('hero')
  const list = [{ y: 0, t: 0 }]
  if (hero) list.push({ y: Math.max(1, hero.offsetHeight - vh * 1.1), t: 0 })
  const pairs = [
    ['about', 1],
    ['education', 1.5],
    ['skills', 2],
    ['experience', 3],
    [`proj-${projects[0]?.id}`, 4],
    [`proj-${projects[1]?.id}`, 5],
    ['contact', 6],
  ]
  for (const [id, t] of pairs) {
    const y = top(id)
    if (y == null) continue
    const yy = Math.max(y - vh * 0.6, list[list.length - 1].y + 1)
    list.push({ y: yy, t })
  }
  return list
}

const ease = (f) => f * f * (3 - 2 * f)
function stationAt(list, y) {
  if (y <= list[0].y) return list[0].t
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1]
    const b = list[i]
    if (y <= b.y) return a.t + (b.t - a.t) * ease((y - a.y) / (b.y - a.y))
  }
  return list[list.length - 1].t
}

const tmpA = new THREE.Vector3()
const tmpB = new THREE.Vector3()
function poseAt(t, wide, outPos, outLook) {
  const i = Math.min(Math.floor(t), N_STATIONS - 1)
  const j = Math.min(i + 1, N_STATIONS - 1)
  const f = t - i
  const A = POSES[i]
  const B = POSES[j]
  const za = S(i)[2]
  const zb = S(j)[2]
  outPos.set(THREE.MathUtils.lerp(A.pos[0], B.pos[0], f), THREE.MathUtils.lerp(A.pos[1], B.pos[1], f), THREE.MathUtils.lerp(za + A.pos[2], zb + B.pos[2], f))
  outLook.set(THREE.MathUtils.lerp(A.look[0], B.look[0], f), THREE.MathUtils.lerp(A.look[1], B.look[1], f), THREE.MathUtils.lerp(za + A.look[2], zb + B.look[2], f))
  if (!wide) {
    // portrait: centre the machines and back off so they fit the narrow frame
    outLook.x = THREE.MathUtils.lerp(outLook.x, outPos.x * 0.2, 0.8) + (t < 0.5 ? 0.6 : 0)
    outPos.z += 4.5
    outPos.y += 0.6
    outLook.y -= t < 0.5 ? 1.2 : 0.2
  }
}

/** Scroll → camera path through the hall; mouse adds parallax; hero scroll dollies in. */
function CameraRig({ stations }) {
  const { camera, size } = useThree()
  const anchors = useRef([{ y: 0, t: 0 }])
  const pos = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const curLook = useRef(new THREE.Vector3(...POSES[0].look))
  useEffect(() => {
    let t = 0
    const update = () => {
      clearTimeout(t)
      t = setTimeout(() => (anchors.current = anchorList()), 120)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(document.body)
    window.addEventListener('resize', update, { passive: true })
    ScrollTrigger.addEventListener('refresh', update)
    return () => {
      clearTimeout(t)
      ro.disconnect()
      window.removeEventListener('resize', update)
      ScrollTrigger.removeEventListener('refresh', update)
    }
  }, [])
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const st = stationAt(anchors.current, bus.scrollY)
    const wide = size.width / size.height > 1.1
    poseAt(st, wide, pos, look)
    // hero: dolly in while the assembly explodes, then back out
    const hp = st < 0.6 ? Math.sin(Math.min(bus.heroProgress, 1) * Math.PI) : 0
    pos.z -= hp * 2.6
    pos.x += hp * (wide ? 2.2 : 0)
    look.x += hp * (wide ? 2.6 : 0)
    pos.x += bus.cursor.nx * 0.35
    pos.y -= bus.cursor.ny * 0.2
    const k = 1 - Math.exp(-dt * 4.5)
    camera.position.lerp(pos, k)
    curLook.current.lerp(look, k)
    camera.lookAt(curLook.current)
    // only draw stations near the camera
    const cz = camera.position.z
    stations.current.forEach((g, i) => g && (g.visible = Math.abs(cz - S(i)[2]) < GAP * 1.9))
  })
  return null
}

/**
 * Readability scrim for the hero copy, drawn INSIDE the room pass (a DOM gradient would also
 * cover the 3D name, which is drawn in a slot on top of the room). Fades out with the copy.
 */
const scrimFrag = /* glsl */ `
uniform vec3 uColor; uniform float uO; uniform float uWide; varying vec2 vUv;
void main(){
  float a = uWide > 0.5 ? smoothstep(0.62, 0.0, vUv.x) * 0.9 : smoothstep(0.25, 0.95, vUv.y) * 0.82;
  gl_FragColor = vec4(uColor, a * uO);
}`
function Scrim({ themeRef }) {
  const mesh = useRef()
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: scrimFrag,
        uniforms: { uColor: { value: new THREE.Color() }, uO: { value: 1 }, uWide: { value: 1 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        fog: false,
      }),
    [],
  )
  useEffect(() => () => mat.dispose(), [mat])
  const fwd = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    const m = mesh.current
    const o = bus.heroCopy
    m.visible = o > 0.01
    if (!m.visible) return
    const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.0
    m.scale.set(h * camera.aspect * 1.02, h * 1.02, 1)
    camera.getWorldDirection(fwd)
    m.position.copy(camera.position).add(fwd)
    m.quaternion.copy(camera.quaternion)
    mat.uniforms.uO.value = o
    mat.uniforms.uWide.value = size.width / size.height > 1.1 ? 1 : 0
    mat.uniforms.uColor.value.set(themeRef.current.bg)
  })
  return (
    <mesh ref={mesh} material={mat} renderOrder={999} frustumCulled={false}>
      <planeGeometry />
    </mesh>
  )
}

/* ── room shell ── */
const floorVert = /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
const floorFrag = /* glsl */ `
uniform vec3 uBase; uniform vec3 uLine; uniform vec3 uFog; uniform float uFar;
varying vec3 vW;
float grid(vec2 p, float s){ vec2 g = abs(fract(p / s - 0.5) - 0.5) / fwidth(p / s); return 1.0 - min(min(g.x, g.y), 1.0); }
void main(){
  float l = max(grid(vW.xz, 1.0) * 0.45, grid(vW.xz, 6.0));
  vec3 c = mix(uBase, uLine, l * 0.55);
  float d = length(cameraPosition - vW);
  c = mix(c, uFog, smoothstep(uFar * 0.35, uFar, d));
  gl_FragColor = vec4(c, 1.0);
}`

function RoomShell({ theme, quality }) {
  const materials = getMaterials()
  const floorMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: floorVert,
        fragmentShader: floorFrag,
        uniforms: { uBase: { value: new THREE.Color() }, uLine: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uFar: { value: 48 } },
        extensions: { derivatives: true },
      }),
    [],
  )
  useEffect(() => {
    floorMat.uniforms.uBase.value.set(theme.floor)
    floorMat.uniforms.uLine.value.set(theme.line)
    floorMat.uniforms.uFog.value.set(theme.bg)
  }, [theme, floorMat])

  // pipes + beams + columns, merged into a single static draw call
  const pipes = useMemo(() => {
    const parts = []
    const L = GAP * N_STATIONS + 30
    const zc = -((N_STATIONS - 1) * GAP) / 2
    for (const [x, y, r] of [[-8.5, 4.2, 0.28], [-8.9, 3.4, 0.18], [8.6, 4.6, 0.32], [8.2, 5.4, 0.16]]) {
      const g = new THREE.CylinderGeometry(r, r, L, 10, 1, true)
      g.rotateX(Math.PI / 2)
      g.translate(x, y, zc)
      parts.push(g)
    }
    for (let i = -1; i < N_STATIONS + 1; i++) {
      const z = -i * GAP - GAP / 2
      for (const x of [-9.5, 9.5]) {
        const col = new THREE.BoxGeometry(0.6, 12, 0.6)
        col.translate(x, 3.4, z)
        parts.push(col)
      }
      const beam = new THREE.BoxGeometry(19.6, 0.5, 0.4)
      beam.translate(0, 9.2, z)
      parts.push(beam)
    }
    const merged = mergeGeometries(parts)
    parts.forEach((p) => p.dispose())
    return merged
  }, [])
  useEffect(() => () => (pipes.dispose(), floorMat.dispose()), [pipes, floorMat])

  // big wall gears — one InstancedMesh; they spin faster near the cursor and with scroll speed
  const gears = useRef()
  const gearGeo = useMemo(() => gearGeometry(24, 0.25, 0.35, { detail: 'low' }), [])
  const gearData = useMemo(() => {
    const out = []
    for (let i = 0; i < N_STATIONS * 2 + 2; i++) {
      const side = i % 2 ? 1 : -1
      out.push({ x: side * 9.1, y: 2 + (i % 3) * 1.6, z: -Math.floor(i / 2) * GAP + (i % 4) * 2.5 - 4, s: 0.5 + ((i * 7) % 5) * 0.18, dir: i % 2 ? 1 : -1, a: i, boost: 0 })
    }
    return out
  }, [])
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const qt = useMemo(() => new THREE.Quaternion(), [])
  const eu = useMemo(() => new THREE.Euler(), [])
  const p = useMemo(() => new THREE.Vector3(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  const { size } = useThree()
  useFrame(({ camera }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const cx = bus.cursor.x
    const cy = bus.cursor.y
    gearData.forEach((g, i) => {
      p.set(g.x, g.y, g.z).project(camera)
      const sx = (p.x * 0.5 + 0.5) * size.width
      const sy = (-p.y * 0.5 + 0.5) * size.height
      const near = p.z < 1 ? Math.max(0, 1 - Math.hypot(sx - cx, sy - cy) / 380) : 0
      g.boost += (near * 5 - g.boost) * 0.08
      g.a += dt * g.dir * 0.25 * (bus.speed + g.boost)
      p.set(g.x, g.y, g.z)
      qt.setFromEuler(eu.set(0, (g.x > 0 ? -1 : 1) * Math.PI / 2, g.a))
      gears.current.setMatrixAt(i, m4.compose(p, qt, sc.setScalar(g.s * 2)))
    })
    gears.current.instanceMatrix.needsUpdate = true
  })

  const zc = -((N_STATIONS - 1) * GAP) / 2
  const shafts = useMemo(() => Array.from({ length: N_STATIONS }, (_, i) => ({ position: [i % 2 ? 2.5 : -2.5, 9, -i * GAP - 1], radius: 3.2, height: 12 })), [])
  const weld = useMemo(() => Array.from({ length: N_STATIONS - 1 }, (_, i) => [i % 2 ? 7.5 : -7.5, 6.8, -i * GAP - GAP / 2]), [])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.6, zc]} material={floorMat}>
        <planeGeometry args={[40, GAP * N_STATIONS + 60]} />
      </mesh>
      <mesh geometry={pipes} material={materials.dark} />
      <instancedMesh ref={gears} args={[gearGeo, materials.black, gearData.length]} frustumCulled={false} />
      {quality.shafts && <LightShafts shafts={shafts} color={theme.shaft} opacity={theme.shaftOpacity} />}
      {quality.shafts && <DustMotes volumes={shafts} count={Math.round(700 * quality.particles)} />}
      <Sparks emitters={weld} count={Math.round(260 * quality.particles) + 40} duty={0.4} />
    </group>
  )
}

const THEMES = {
  dark: { bg: '#0b0d10', floor: '#101318', line: '#2a3a4a', shaft: '#9fd2ff', shaftOpacity: 0.085, ambient: 0.35, hemiSky: '#9fb4c8', hemiGround: '#14171c' },
  light: { bg: '#cfd8e2', floor: '#d6dee7', line: '#8fa6bd', shaft: '#ffffff', shaftOpacity: 0.12, ambient: 0.8, hemiSky: '#ffffff', hemiGround: '#9aa6b2' },
}
function useRoomTheme() {
  const get = () => (document.documentElement.dataset.theme === 'light' ? THEMES.light : THEMES.dark)
  const [theme, setTheme] = useState(get)
  const ref = useRef(theme)
  ref.current = theme
  const { scene } = useThree()
  useEffect(() => {
    scene.background = new THREE.Color(theme.bg)
    if (!scene.fog) scene.fog = new THREE.Fog(theme.bg, 16, 48)
    scene.fog.color.set(theme.bg)
  }, [theme, scene])
  useEffect(() => {
    const mo = new MutationObserver(() => setTheme(get()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])
  return ref
}

/** Lights that follow the camera's look target (cheap: two point lights for the whole hall). */
function RoomLights({ themeRef }) {
  const rim = useRef()
  const fill = useRef()
  const hemi = useRef()
  const amb = useRef()
  const green = useMemo(() => new THREE.Color('#38e07b'), [])
  const orange = useMemo(() => new THREE.Color('#ff6b1a'), [])
  useFrame(({ camera }) => {
    const z = camera.position.z - 9
    rim.current.position.set(-3, 3.5, z - 4)
    fill.current.position.set(4, 1, z + 4)
    rim.current.color.copy(orange).lerp(green, bus.success)
    rim.current.intensity = 60 + bus.engine.level * 40 + bus.success * 60
    const th = themeRef.current
    hemi.current.color.set(th.hemiSky)
    hemi.current.groundColor.set(th.hemiGround)
    amb.current.intensity = th.ambient * (1 + bus.success * 0.5)
  })
  return (
    <>
      <ambientLight ref={amb} intensity={0.35} />
      <hemisphereLight ref={hemi} intensity={0.55} />
      <directionalLight position={[6, 10, 6]} intensity={1.4} />
      <pointLight ref={rim} intensity={60} distance={18} decay={1.6} />
      <pointLight ref={fill} color="#3fb6ff" intensity={18} distance={16} decay={1.6} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 5, -2]} scale={[10, 2, 1]} rotation-x={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.4} color="#3fb6ff" position={[-5, 0, 1]} scale={[3, 8, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={2} color="#ff8a3d" position={[5, -1, 1]} scale={[3, 6, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="ring" intensity={1.5} position={[0, 0, 6]} scale={3} />
      </Environment>
    </>
  )
}

/** The continuous industrial hall behind the whole page. */
export default function MachineRoom() {
  const quality = useQuality()
  const themeRef = useRoomTheme()
  const stations = useRef([])
  const set = (i) => (el) => (stations.current[i] = el)
  return (
    <>
      <RoomLights themeRef={themeRef} />
      <RoomShell theme={themeRef.current} quality={quality} />
      <group ref={set(0)}>
        <HeroStation position={S(0)} />
      </group>
      <group ref={set(1)}>
        <EngineStation position={[3, 0, S(1)[2]]} />
      </group>
      <group ref={set(2)}>
        <ConveyorStation position={[-1.5, 0, S(2)[2]]} />
      </group>
      <group ref={set(3)}>
        <TurbineStation position={[2.4, 0, S(3)[2]]} />
      </group>
      <group ref={set(4)}>
        <BenchStation position={[-2, 0, S(4)[2]]} />
      </group>
      <group ref={set(5)}>
        <RotorStation position={[2.5, 0, S(5)[2]]} />
      </group>
      <group ref={set(6)}>
        <ControlStation position={[3.2, -0.4, S(6)[2] - 6]} />
      </group>
      <Scrim themeRef={themeRef} />
      <CameraRig stations={stations} />
    </>
  )
}
