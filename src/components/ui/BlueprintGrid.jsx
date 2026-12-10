import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { useStageStatus } from '../../lib/stageStore'

/**
 * Fixed full-page engineering blueprint background: a two-scale grid plus
 * technical-drawing marks (dimension lines, centre marks, section arrows)
 * that fade in and out on staggered timers.
 */
const marks = [
  { type: 'dim', x: '6%', y: '18%', w: 220, label: '220.00' },
  { type: 'centre', x: '86%', y: '12%' },
  { type: 'section', x: '78%', y: '46%', label: 'A' },
  { type: 'centre', x: '12%', y: '58%' },
  { type: 'dim-v', x: '93%', y: '64%', h: 160, label: 'Ø 48 H7' },
  { type: 'dim', x: '30%', y: '88%', w: 160, label: '160 ±0.05' },
  { type: 'section', x: '4%', y: '82%', label: 'B' },
  { type: 'centre', x: '56%', y: '30%' },
]

function Mark({ m, delay }) {
  const style = { left: m.x, top: m.y, animationDelay: `${delay}s` }
  const stroke = 'var(--cyan)'
  if (m.type === 'centre') {
    return (
      <svg className="blueprint-mark absolute" style={style} width="70" height="70" viewBox="-35 -35 70 70">
        <circle r="18" fill="none" stroke={stroke} strokeWidth="0.8" />
        <path d="M-32 0H-22M-14 0H-6M-2 0H2M6 0H14M22 0H32M0 -32V-22M0 -14V-6M0 -2V2M0 6V14M0 22V32" stroke={stroke} strokeWidth="0.8" />
      </svg>
    )
  }
  if (m.type === 'section') {
    return (
      <svg className="blueprint-mark absolute" style={style} width="140" height="60" viewBox="0 0 140 60">
        <path d="M10 30H130" stroke={stroke} strokeWidth="1.2" strokeDasharray="14 4 3 4" />
        <path d="M10 30V8M4 16L10 6L16 16" fill="none" stroke={stroke} strokeWidth="1.2" />
        <path d="M130 30V8M124 16L130 6L136 16" fill="none" stroke={stroke} strokeWidth="1.2" />
        <text x="10" y="50" fill={stroke} fontSize="12" fontFamily="var(--font-mono)" textAnchor="middle">{m.label}</text>
        <text x="130" y="50" fill={stroke} fontSize="12" fontFamily="var(--font-mono)" textAnchor="middle">{m.label}</text>
      </svg>
    )
  }
  if (m.type === 'dim-v') {
    return (
      <svg className="blueprint-mark absolute" style={style} width="60" height={m.h + 20} viewBox={`0 0 60 ${m.h + 20}`}>
        <path d={`M20 10V${m.h + 10}M10 10H30M10 ${m.h + 10}H30`} stroke={stroke} strokeWidth="0.8" />
        <path d={`M20 10l-3 9h6z M20 ${m.h + 10}l-3 -9h6z`} fill={stroke} />
        <text x="34" y={m.h / 2 + 14} fill={stroke} fontSize="10" fontFamily="var(--font-mono)" transform={`rotate(-90 34 ${m.h / 2 + 14})`} textAnchor="middle">{m.label}</text>
      </svg>
    )
  }
  return (
    <svg className="blueprint-mark absolute" style={style} width={m.w + 20} height="44" viewBox={`0 0 ${m.w + 20} 44`}>
      <path d={`M10 4V40M${m.w + 10} 4V40M10 28H${m.w + 10}`} stroke={stroke} strokeWidth="0.8" />
      <path d={`M10 28l9 -3v6z M${m.w + 10} 28l-9 -3v6z`} fill={stroke} />
      <text x={m.w / 2 + 10} y="22" fill={stroke} fontSize="10" fontFamily="var(--font-mono)" textAnchor="middle">{m.label}</text>
    </svg>
  )
}

export default function BlueprintGrid() {
  const grid = useRef(null)
  const markLayer = useRef(null)
  // once the 3D machine room is drawn behind the page, the flat grid steps back
  const roomLive = useStageStatus().phase === 'ready'
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let last = -1
    // transform-only parallax on the shared ticker (no background-position repaints)
    const tick = () => {
      const y = window.scrollY
      if (y === last) return
      last = y
      if (grid.current) grid.current.style.transform = `translate3d(0, ${(-(y * 0.15) % 120).toFixed(1)}px, 0)`
      if (markLayer.current) markLayer.current.style.transform = `translate3d(0, ${((-y * 0.06) % 400).toFixed(1)}px, 0)`
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className={`absolute inset-0 transition-opacity duration-700 ${roomLive ? 'opacity-25' : 'opacity-100'}`}>
        <div
          ref={grid}
          className="absolute inset-x-0 -top-px -bottom-[121px]"
          style={{
            backgroundImage: `
            linear-gradient(var(--grid-major) 1px, transparent 1px),
            linear-gradient(90deg, var(--grid-major) 1px, transparent 1px),
            linear-gradient(var(--grid-minor) 1px, transparent 1px),
            linear-gradient(90deg, var(--grid-minor) 1px, transparent 1px)`,
            backgroundSize: '120px 120px, 120px 120px, 24px 24px, 24px 24px',
            backgroundPosition: '-1px -1px',
          }}
        />
      </div>
      <div
        className={`absolute inset-0 transition-opacity duration-700 ${roomLive ? 'opacity-0' : 'opacity-100'}`}
        style={{ background: 'radial-gradient(ellipse at 50% 30%, transparent 30%, var(--bg) 95%)' }}
      />
      <div ref={markLayer} className="absolute inset-x-0 -top-[200px] -bottom-[200px] hidden opacity-60 md:block">
        {marks.map((m, i) => (
          <Mark key={i} m={m} delay={i * 1.15} />
        ))}
      </div>
    </div>
  )
}
