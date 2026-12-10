import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useFinePointer } from '../../hooks/useMedia'
import { bus } from '../../lib/machineBus'

const CLICKABLE = 'a, button, [role="button"], [role="radio"], select, label, summary, [data-cursor]'

/** Crosshair cursor for mouse users; over anything clickable it becomes a small spinning gear. */
export default function Cursor() {
  const fine = useFinePointer()
  const cross = useRef(null)
  const gear = useRef(null)
  const dot = useRef(null)

  useEffect(() => {
    if (!fine) return
    const root = document.documentElement
    root.classList.add('has-reticle')
    let x = -100, y = -100, rx = -100, ry = -100, active = false, hidden = true, text = false, spin = 0, press = 1
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const onMove = (e) => {
      x = e.clientX
      y = e.clientY
      if (hidden) {
        hidden = false
        rx = x
        ry = y
      }
      const t = e.target.closest?.(`${CLICKABLE}, input, textarea`)
      text = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') && t.type !== 'range'
      active = !!t && !text
      bus.cursor.overClickable = active
    }
    const onLeave = () => (hidden = true)
    const onDown = () => (press = 0.75)
    const onUp = () => (press = 1)

    const tick = (_, dms) => {
      const k = reduced ? 1 : 0.24
      rx += (x - rx) * k
      ry += (y - ry) * k
      spin += (dms / 1000) * (active ? 220 : 0) * bus.speed
      const show = hidden || text ? '0' : '1'
      cross.current.style.opacity = !active ? show : '0'
      gear.current.style.opacity = active ? show : '0'
      dot.current.style.opacity = hidden ? '0' : '1'
      dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`
      cross.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(${press})`
      gear.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) rotate(${spin.toFixed(1)}deg) scale(${press})`
    }
    gsap.ticker.add(tick)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    return () => {
      gsap.ticker.remove(tick)
      root.classList.remove('has-reticle')
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
    }
  }, [fine])

  if (!fine) return null
  const teeth = 10
  const gearPath = Array.from({ length: teeth }, (_, i) => {
    const a = (i / teeth) * Math.PI * 2
    const w = Math.PI / teeth / 1.6
    const p = (r, ang) => `${(Math.cos(ang) * r).toFixed(2)} ${(Math.sin(ang) * r).toFixed(2)}`
    return `${i ? 'L' : 'M'}${p(9, a - w * 1.3)}L${p(13, a - w * 0.7)}L${p(13, a + w * 0.7)}L${p(9, a + w * 1.3)}`
  }).join('') + 'Z'
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100]">
      <div ref={cross} className="absolute top-0 left-0 opacity-0 transition-opacity duration-150">
        <svg width="36" height="36" viewBox="-18 -18 36 36" className="-translate-x-1/2 -translate-y-1/2 overflow-visible">
          <circle r="11" fill="none" stroke="var(--accent)" strokeWidth="1.2" />
          <path d="M0 -17V-7M0 7V17M-17 0H-7M7 0H17" stroke="var(--accent)" strokeWidth="1.2" />
          <circle r="15" fill="none" stroke="var(--cyan)" strokeWidth="0.6" strokeDasharray="2 4" opacity="0.7" />
        </svg>
      </div>
      <div ref={gear} className="absolute top-0 left-0 opacity-0 transition-opacity duration-150">
        <svg width="32" height="32" viewBox="-16 -16 32 32" className="-translate-x-1/2 -translate-y-1/2 overflow-visible">
          <path d={gearPath} fill="color-mix(in srgb, var(--accent) 22%, transparent)" stroke="var(--accent)" strokeWidth="1.2" strokeLinejoin="round" />
          <circle r="3.5" fill="none" stroke="var(--accent)" strokeWidth="1.2" />
        </svg>
      </div>
      <div ref={dot} className="absolute top-0 left-0 opacity-0">
        <span className="block h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent" />
      </div>
    </div>
  )
}
