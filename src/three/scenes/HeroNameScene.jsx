import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import fontJson from '../fonts/orbitron-name.typeface.json'
import { bus, emit } from '../../lib/machineBus'
import { useSlot } from '../stage/slotRuntime'
import StudioLights from '../StudioLights'
import { getMaterials } from '../materials'

const font = new FontLoader().parse(fontJson)
const geoCache = new Map()
function glyph(ch, size) {
  const key = `${ch}|${Math.round(size)}`
  if (geoCache.has(key)) return geoCache.get(key)
  const g = new TextGeometry(ch, {
    font,
    size,
    depth: size * 0.2,
    curveSegments: 5,
    bevelEnabled: true,
    bevelThickness: size * 0.03,
    bevelSize: size * 0.018,
    bevelSegments: 2,
  })
  g.computeBoundingBox()
  const bb = g.boundingBox
  const cy = (bb.min.y + bb.max.y) / 2
  // centred on the glyph so a hover turn pivots about the letter's middle
  g.translate(-(bb.min.x + bb.max.x) / 2, -cy, -size * 0.1)
  const out = { g, cy }
  geoCache.set(key, out)
  return out
}

/**
 * One letter: turns like a dial knob when hovered — in the screen plane (Z axis), so it never goes
 * edge-on and disappears (an X-axis flip made the name look like it was blinking).
 */
function Letter({ ch, x, y, size, material }) {
  const ref = useRef()
  const target = useRef(0)
  const { g, cy } = useMemo(() => glyph(ch, size), [ch, size])
  useFrame((_, dt) => {
    const m = ref.current
    m.rotation.z += (target.current - m.rotation.z) * Math.min(1, dt * 7)
  })
  return (
    <mesh
      ref={ref}
      geometry={g}
      material={material}
      position={[x, y + cy, 0]}
      onPointerOver={(e) => {
        e.stopPropagation()
        // one full turn per hover (ends upright), only once the previous turn has settled
        if (Math.abs(target.current - ref.current.rotation.z) < 0.05) target.current -= Math.PI * 2
      }}
    />
  )
}

/**
 * Extruded metal name, laid exactly over the HTML <h1> (orthographic, 1 unit = 1 CSS px).
 * Letter positions come from per-character spans in the heading, so layout, wrapping and
 * font size always match the real text (which stays in the DOM for SEO / screen readers).
 */
export default function HeroNameScene() {
  const slot = useSlot()
  const [letters, setLetters] = useState([])
  const mats = useMemo(() => {
    const m = getMaterials()
    const steel = m.steel.clone()
    const orange = new THREE.MeshStandardMaterial({ color: '#ff6b1a', metalness: 0.85, roughness: 0.28, emissive: '#ff4d00', emissiveIntensity: 0.35 })
    for (const x of [steel, orange]) x.transparent = true
    return { steel, orange }
  }, [])
  useEffect(() => () => (mats.steel.dispose(), mats.orange.dispose()), [mats])

  useEffect(() => {
    const h1 = slot.track
    const asc = fontJson.ascender / fontJson.resolution
    const desc = fontJson.descender / fontJson.resolution
    const measure = () => {
      const r = h1.getBoundingClientRect()
      const out = []
      h1.querySelectorAll('[data-ch]').forEach((sp, i) => {
        const c = sp.textContent
        if (!c.trim()) return
        const b = sp.getBoundingClientRect()
        const fs = parseFloat(getComputedStyle(sp).fontSize)
        // baseline inside the span's line box (line-height ≈ 1)
        const baseline = b.top + (b.height - (asc - desc) * fs) / 2 + asc * fs
        out.push({
          key: i,
          ch: c,
          x: b.left + b.width / 2 - r.left - r.width / 2,
          y: r.height / 2 - (baseline - r.top),
          size: fs,
          accent: sp.dataset.accent === '1',
        })
      })
      setLetters(out)
    }
    measure()
    let t = 0
    const ro = new ResizeObserver(() => {
      clearTimeout(t)
      t = setTimeout(measure, 80)
    })
    ro.observe(h1)
    document.fonts?.ready.then(measure)
    return () => {
      clearTimeout(t)
      ro.disconnect()
    }
  }, [slot])

  // hand-over from the HTML text: the 3D letters fade in only after they have really been drawn
  // (first frames include shader compiles), and the HTML text fades out over the same time
  const reveal = useRef(0)
  const frames = useRef(0)
  const shown = useRef(false)
  useEffect(
    () => () => {
      if (shown.current) emit('hero-name', false)
    },
    [],
  )

  const group = useRef()
  const light = useRef()
  useFrame(({ clock, size }, dt) => {
    const t = clock.elapsedTime
    if (letters.length && ++frames.current > 2) {
      if (!shown.current) {
        shown.current = true
        emit('hero-name', true)
      }
      reveal.current = Math.min(1, reveal.current + dt / 0.5)
    }
    light.current.position.set(Math.sin(t * 0.7) * size.width * 0.6, size.height * 0.4, 260)
    group.current.rotation.y += (bus.cursor.nx * 0.12 - group.current.rotation.y) * 0.06
    group.current.rotation.x += (bus.cursor.ny * 0.08 - group.current.rotation.x) * 0.06
    const o = bus.heroCopy * reveal.current
    mats.steel.opacity = o
    mats.orange.opacity = o
    // drawn (invisible) from the start so shaders compile before the fade-in
    group.current.visible = !letters.length ? false : reveal.current === 0 || o > 0.02
  })

  return (
    <>
      <StudioLights rim={false} intensity={1.1} />
      <pointLight ref={light} intensity={2.4} decay={0} color="#ffffff" />
      <group ref={group}>
        {letters.map((l) => (
          <Letter key={l.key} ch={l.ch} x={l.x} y={l.y} size={l.size} material={l.accent ? mats.orange : mats.steel} />
        ))}
      </group>
    </>
  )
}
