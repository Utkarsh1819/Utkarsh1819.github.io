import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

let lenis = null

/** Lenis smooth scrolling wired into GSAP's ticker so ScrollTrigger stays in sync. */
export function initSmoothScroll({ reduced }) {
  if (reduced || lenis) return () => {}
  // gentle wheel smoothing only; touch keeps native momentum (syncTouch off) so nothing fights the user
  lenis = new Lenis({ lerp: 0.12, smoothWheel: true, syncTouch: false, wheelMultiplier: 1 })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (time) => lenis.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(tick)
    lenis.destroy()
    lenis = null
  }
}

/** Scroll to a section id (or element) — uses Lenis when active. */
export function scrollToTarget(target, offset = -72) {
  const el = typeof target === 'string' ? document.getElementById(target.replace('#', '')) : target
  if (!el) return
  if (lenis) lenis.scrollTo(el, { offset, duration: 1.4 })
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior: 'smooth' })
}

export const pauseScroll = () => lenis?.stop()
export const resumeScroll = () => lenis?.start()

/** Intercept in-page anchor clicks so they go through Lenis. */
export function bindAnchorLinks() {
  const onClick = (e) => {
    const a = e.target.closest?.('a[href^="#"]')
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return
    const id = a.getAttribute('href').slice(1)
    const el = id && document.getElementById(id)
    if (!el) return
    e.preventDefault()
    scrollToTarget(el, id === 'hero' ? 0 : -72)
    history.replaceState(null, '', `#${id}`)
  }
  document.addEventListener('click', onClick)
  return () => document.removeEventListener('click', onClick)
}

export { gsap, ScrollTrigger }
