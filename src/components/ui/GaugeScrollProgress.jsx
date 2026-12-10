import { useScroll, useSpring, useTransform, useMotionValueEvent, m } from 'framer-motion'
import { useRef, useState } from 'react'

/** Analog pressure gauge (bottom-left) whose needle tracks page scroll, plus a hot-metal bar on top. */
export default function GaugeScrollProgress() {
  const { scrollYProgress } = useScroll()
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 14, mass: 0.6 }) // slight needle overshoot
  const needle = useTransform(smooth, [0, 1], [-135, 135])
  const [pct, setPct] = useState(0)
  const needleRef = useRef(null)
  useMotionValueEvent(scrollYProgress, 'change', (v) => setPct(Math.round(v * 100)))
  useMotionValueEvent(needle, 'change', (v) => needleRef.current?.setAttribute('transform', `rotate(${v.toFixed(2)})`))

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
      <m.div
        aria-hidden="true"
        className="fixed top-0 right-0 left-0 z-[60] h-[3px] origin-left"
        style={{ scaleX: smooth, background: 'linear-gradient(90deg, #ff3d00, var(--accent), #ffd27a)', boxShadow: '0 0 12px var(--accent)' }}
      />
      <div
        role="progressbar"
        aria-label="Page scroll progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="fixed bottom-4 left-4 z-40 hidden h-[96px] w-[96px] rounded-full p-1 shadow-[var(--shadow)] sm:block"
        style={{ background: 'radial-gradient(circle at 35% 30%, #d9dee4, #6b737d 55%, #2a2f35)' }}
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
            {pct}
          </text>
          <g ref={needleRef} transform="rotate(-135)">
            <path d="M -1.8 6 L 0 -40 L 1.8 6 Z" fill="#d62d1e" />
          </g>
          <circle r="5" fill="#2a2f35" />
          <circle r="2" fill="#9aa3ad" />
        </svg>
      </div>
    </>
  )
}
