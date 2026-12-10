import { useEffect, useRef } from 'react'
import { gsap } from '../../lib/smoothScroll'

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Analog pressure gauge (bottom-left) whose needle tracks page scroll, plus a hot-metal bar on top.
 * Runs on the shared GSAP ticker and writes straight to the DOM (no React re-renders while
 * scrolling). The needle follows a critically damped spring: it glides and settles without
 * overshoot or jitter; the readout rolls with the needle rather than jumping.
 */
export default function GaugeScrollProgress() {
  const bar = useRef(null)
  const dial = useRef(null)
  const needleRef = useRef(null)
  const readout = useRef(null)

  useEffect(() => {
    const reduced = reduceMotion()
    let max = 1
    const measure = () => (max = Math.max(1, document.documentElement.scrollHeight - innerHeight))
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    addEventListener('resize', measure, { passive: true })

    const target = () => Math.min(1, Math.max(0, scrollY / max))
    let x = target() // smoothed progress
    let v = 0 // its velocity
    let shownPct = -1
    let shownDeg = null
    const W = 9 // spring frequency (rad/s): ~0.35 s to settle, critically damped → no overshoot

    const draw = () => {
      const deg = -135 + x * 270
      const d = deg.toFixed(1)
      if (d !== shownDeg) {
        shownDeg = d
        needleRef.current?.setAttribute('transform', `rotate(${d})`)
        if (bar.current) bar.current.style.transform = `scaleX(${x.toFixed(4)})`
      }
      const pct = Math.round(x * 100)
      if (pct !== shownPct) {
        shownPct = pct
        if (readout.current) readout.current.textContent = String(pct)
        dial.current?.setAttribute('aria-valuenow', String(pct))
      }
    }
    const tick = (_, dtMs) => {
      const t = target()
      if (reduced) x = t
      else {
        const dt = Math.min(dtMs / 1000, 0.05)
        // semi-implicit critically damped spring toward t
        v += (W * W * (t - x) - 2 * W * v) * dt
        x += v * dt
        if (Math.abs(t - x) < 1e-4 && Math.abs(v) < 1e-4) (x = t), (v = 0)
      }
      draw()
    }
    draw()
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      ro.disconnect()
      removeEventListener('resize', measure)
    }
  }, [])

  const pt = (deg, r) => {
    const a = ((deg - 90) * Math.PI) / 180
    return [r * Math.cos(a), r * Math.sin(a)]
  }
  const arc = (a0, a1, r) => {
    const [x0, y0] = pt(a0, r)
    const [x1, y1] = pt(a1, r)
    return `M ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`
  }
  const majors = [0, 20, 40, 60, 80, 100]

  return (
    <>
      <div
        ref={bar}
        aria-hidden="true"
        className="fixed top-0 right-0 left-0 z-[60] h-[3px] origin-left will-change-transform"
        style={{ transform: 'scaleX(0)', background: 'linear-gradient(90deg, #ff3d00, var(--accent), #ffd27a)', boxShadow: '0 0 12px var(--accent)' }}
      />
      <div
        ref={dial}
        role="progressbar"
        aria-label="Page scroll progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        className="fixed left-3 z-40 h-[68px] w-[68px] rounded-full p-[3px] shadow-[var(--shadow)] sm:left-4 sm:h-[96px] sm:w-[96px] sm:p-1"
        style={{ bottom: 'calc(0.75rem + env(safe-area-inset-bottom))', background: 'radial-gradient(circle at 35% 30%, #d9dee4, #6b737d 55%, #2a2f35)' }}
      >
        <svg viewBox="-50 -50 100 100" className="h-full w-full rounded-full" aria-hidden="true">
          <circle r="48" fill="#f1ede4" className="light:fill-[#f8fbff]" />
          <circle r="48" fill="url(#gauge-glass)" />
          <defs>
            <radialGradient id="gauge-glass" cx="35%" cy="25%">
              <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
              <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <path d={arc(-135, 81, 38)} fill="none" stroke="#2f7d46" strokeWidth="3" />
          <path d={arc(81, 135, 38)} fill="none" stroke="#d62d1e" strokeWidth="3" />
          {Array.from({ length: 21 }, (_, i) => -135 + i * 13.5).map((t, i) => (
            <line key={t} x1="0" y1="-41" x2="0" y2={i % 4 === 0 ? -33 : -37} stroke="#1a1d22" strokeWidth={i % 4 === 0 ? 1.4 : 0.8} transform={`rotate(${t})`} />
          ))}
          {majors.map((v) => {
            const [x, y] = pt(-135 + v * 2.7, 26)
            return (
              <text key={v} x={x} y={y + 2.5} fontSize="6.5" textAnchor="middle" fill="#1a1d22" fontFamily="var(--font-mono)">
                {v}
              </text>
            )
          })}
          <text y="17" textAnchor="middle" fontSize="5" letterSpacing="0.8" fill="#4a4f57" fontFamily="var(--font-mono)">
            PSI · SCROLL
          </text>
          <text y="28" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1a1d22" fontFamily="var(--font-mono)">
            <tspan ref={readout}>0</tspan>
          </text>
          <g ref={needleRef} transform="rotate(-135)" style={{ willChange: 'transform' }}>
            <path d="M -1.8 6 L 0 -40 L 1.8 6 Z" fill="#d62d1e" />
          </g>
          <circle r="5" fill="#2a2f35" />
          <circle r="2" fill="#9aa3ad" />
        </svg>
      </div>
    </>
  )
}
