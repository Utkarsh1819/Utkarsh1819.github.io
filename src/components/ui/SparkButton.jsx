import { useCallback, useEffect, useRef } from 'react'
import { prefersReducedMotion } from '../../lib/gearClock'

const variants = {
  primary: 'bg-accent text-on-accent border-accent hover:brightness-110',
  hire: 'bg-accent text-on-accent border-accent glow-orange hover:brightness-110',
  secondary: 'bg-panel2 text-fg border-line hover:border-cyan hover:text-cyan',
  ghost: 'bg-transparent text-fg border-line hover:border-accent hover:text-accent',
}

/**
 * A button / link that presses like a mechanical switch and throws a few sparks on hover.
 * Renders an <a> when `href` is given.
 */
export default function SparkButton({ href, variant = 'primary', className = '', children, sparks = true, ...rest }) {
  const ref = useRef(null)
  const lastBurst = useRef(0)

  const burst = useCallback(() => {
    if (!sparks || prefersReducedMotion()) return
    const now = performance.now()
    if (now - lastBurst.current < 450) return
    lastBurst.current = now
    const el = ref.current
    if (!el) return
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('span')
      s.className = 'spark'
      const fromLeft = Math.random() < 0.5
      s.style.left = `${fromLeft ? Math.random() * 30 : 70 + Math.random() * 30}%`
      s.style.top = `${Math.random() < 0.5 ? 0 : 100}%`
      const ang = Math.random() * Math.PI * 2
      const dist = 18 + Math.random() * 34
      s.style.setProperty('--dx', `${Math.cos(ang) * dist}px`)
      s.style.setProperty('--dy', `${Math.sin(ang) * dist + 10}px`)
      s.style.animationDelay = `${Math.random() * 80}ms`
      el.appendChild(s)
      setTimeout(() => s.remove(), 750)
    }
  }, [sparks])

  // magnetic pull toward the cursor (fine pointers only, transform-only)
  useEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion() || !window.matchMedia('(pointer: fine)').matches) return
    const R = 70
    let raf = 0
    const move = (e) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        const dx = e.clientX - cx
        const dy = e.clientY - cy
        const near = Math.abs(dx) < r.width / 2 + R && Math.abs(dy) < r.height / 2 + R
        el.style.translate = near ? `${(dx * 0.18).toFixed(1)}px ${(dy * 0.25).toFixed(1)}px` : ''
      })
    }
    const reset = () => (el.style.translate = '')
    const zone = el.parentElement
    zone?.addEventListener('pointermove', move, { passive: true })
    zone?.addEventListener('pointerleave', reset)
    return () => {
      cancelAnimationFrame(raf)
      zone?.removeEventListener('pointermove', move)
      zone?.removeEventListener('pointerleave', reset)
    }
  }, [])

  const cls = `switch [transition:translate_.25s_cubic-bezier(.3,.7,.2,1),transform_.15s,filter_.15s] relative inline-flex items-center justify-center gap-2 rounded-sm border px-5 py-3 font-display text-sm font-semibold tracking-wider uppercase select-none ${variants[variant]} ${className}`
  const props = { ref, className: cls, onPointerEnter: burst, onFocus: burst, ...rest }
  return href ? (
    <a href={href} {...props}>
      {children}
    </a>
  ) : (
    <button type="button" {...props}>
      {children}
    </button>
  )
}
