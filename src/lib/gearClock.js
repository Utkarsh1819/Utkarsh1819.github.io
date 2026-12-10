import { gsap } from 'gsap'
import { bus } from './machineBus'

/**
 * Every SVG gear on the page shares one angle, advanced on GSAP's ticker (the site's
 * single animation loop). Speed follows the machine bus: scroll faster → gears spin faster,
 * then coast back to idle.
 */
const listeners = new Set()
let angle = 0
let running = false
const BASE_DEG_PER_SEC = 10

const reduced =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function tick(_, deltaMs) {
  const dt = Math.min(deltaMs / 1000, 0.05)
  angle += BASE_DEG_PER_SEC * bus.speed * dt
  listeners.forEach((fn) => fn(angle))
}

export function subscribeGearClock(fn) {
  listeners.add(fn)
  fn(angle)
  if (!running && !reduced) {
    running = true
    gsap.ticker.add(tick)
  }
  return () => {
    listeners.delete(fn)
    if (!listeners.size && running) {
      running = false
      gsap.ticker.remove(tick)
    }
  }
}

export const prefersReducedMotion = () => reduced
