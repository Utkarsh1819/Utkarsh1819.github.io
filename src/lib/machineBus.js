import { gsap } from 'gsap'

/**
 * Shared, mutable machine state — read every frame by the 3D stage, the SVG gears,
 * the cursor and the conveyor belts. Nothing in here triggers React renders.
 * Everything is advanced by ONE loop: GSAP's ticker (which also drives Lenis,
 * ScrollTrigger and the WebGL stage).
 */
export const bus = {
  time: 0,
  dt: 0.016,
  scrollY: 0,
  velocity: 0, // px/s, smoothed
  boost: 0, // 0…4 — rises fast with scroll speed, eases back to idle
  speed: 1, // global machine speed multiplier = 1 + boost (+ engine)
  cursor: { x: -9999, y: -9999, nx: 0, ny: 0, overClickable: false },
  engine: { on: false, level: 0 }, // hero "Start Engine" toggle, level eases 0↔1
  success: 0, // 0…1 — control-room lights turn green after a sent message
  heroProgress: 0, // 0…1 scroll progress through the pinned hero
  heroCopy: 1, // opacity of the hero copy (3D name fades with it)
  idle: 0, // seconds since last scroll / pointer input
}

const handlers = new Map()
export function on(evt, fn) {
  if (!handlers.has(evt)) handlers.set(evt, new Set())
  handlers.get(evt).add(fn)
  return () => handlers.get(evt).delete(fn)
}
export function emit(evt, payload) {
  handlers.get(evt)?.forEach((fn) => fn(payload))
}

export function setEngine(onOff) {
  bus.engine.on = onOff
  emit('engine', onOff)
}

let successUntil = 0
export function celebrate() {
  successUntil = performance.now() + 6000
  emit('success')
}

let started = false
let lastY = 0
export function startMachineBus() {
  if (started || typeof window === 'undefined') return
  started = true
  lastY = window.scrollY
  const onMove = (e) => {
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return
    bus.cursor.x = e.clientX
    bus.cursor.y = e.clientY
    bus.cursor.nx = (e.clientX / window.innerWidth) * 2 - 1
    bus.cursor.ny = (e.clientY / window.innerHeight) * 2 - 1
    bus.idle = 0
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  gsap.ticker.add(tick)
}

function tick(time, deltaMs) {
  const dt = Math.min(deltaMs / 1000, 0.05) || 0.016
  bus.time = time
  bus.dt = dt
  const y = window.scrollY
  const inst = Math.abs(y - lastY) / dt
  if (y !== lastY) bus.idle = 0
  lastY = y
  bus.scrollY = y
  bus.idle += dt
  bus.velocity += (inst - bus.velocity) * 0.12
  const target = Math.min(bus.velocity / 700, 4)
  // physics feel: spin up quickly, coast back to idle slowly
  bus.boost += (target - bus.boost) * (target > bus.boost ? 0.22 : 0.035)
  const e = bus.engine
  e.level += ((e.on ? 1 : 0) - e.level) * (e.on ? 0.025 : 0.04)
  bus.speed = 1 + bus.boost + e.level * 1.6
  const succ = performance.now() < successUntil ? 1 : 0
  bus.success += (succ - bus.success) * 0.04
}
