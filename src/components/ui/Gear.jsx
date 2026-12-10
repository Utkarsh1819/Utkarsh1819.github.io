import { useEffect, useMemo, useRef } from 'react'
import { gearPath, resolveTrain, webHoles } from '../../lib/gearMath'
import { subscribeGearClock } from '../../lib/gearClock'

/** A single static gear shape (used inside GearTrain, the loader, footer, favicon-like marks). */
export function GearShape({ teeth, module = 4, variant = 'solid', holes = true, className = '' }) {
  const d = useMemo(() => gearPath(teeth, module), [teeth, module])
  const web = useMemo(() => (holes && teeth >= 14 ? webHoles(teeth, module) : []), [teeth, module, holes])
  const outline = variant === 'outline'
  return (
    <g className={className}>
      <path
        d={d}
        fillRule="evenodd"
        fill={outline ? 'none' : 'var(--gear-fill)'}
        stroke={outline ? 'currentColor' : 'var(--gear-stroke)'}
        strokeWidth={outline ? 1 : 1.2}
        vectorEffect="non-scaling-stroke"
      />
      {web.map((h, i) => (
        <circle
          key={i}
          cx={h.cx}
          cy={h.cy}
          r={h.r}
          fill={outline ? 'none' : 'var(--bg)'}
          stroke={outline ? 'currentColor' : 'var(--gear-stroke)'}
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {/* centre mark */}
      <path
        d={`M -6 0 H 6 M 0 -6 V 6`}
        stroke="var(--accent)"
        strokeWidth="1"
        opacity="0.8"
        vectorEffect="non-scaling-stroke"
      />
    </g>
  )
}

/**
 * GearTrain — a chain of correctly meshing gears animated by the shared gear clock.
 * Opposite directions and speed ratios follow the tooth counts automatically.
 *
 * gears: [{ teeth, angle? , parent? }] — see lib/gearMath.resolveTrain
 */
export default function GearTrain({
  gears,
  module = 4,
  speed = 1,
  variant = 'solid',
  className = '',
  title,
  pad = 8,
}) {
  const resolved = useMemo(() => resolveTrain(gears, module), [gears, module])
  const refs = useRef([])
  const svgRef = useRef(null)

  const box = useMemo(() => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    resolved.forEach((g) => {
      const R = g.r + module
      minX = Math.min(minX, g.x - R)
      minY = Math.min(minY, g.y - R)
      maxX = Math.max(maxX, g.x + R)
      maxY = Math.max(maxY, g.y + R)
    })
    return [minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2]
  }, [resolved, module, pad])

  useEffect(() => {
    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    if (svgRef.current) io.observe(svgRef.current)
    const unsub = subscribeGearClock((a) => {
      if (!visible) return
      resolved.forEach((g, i) => {
        const el = refs.current[i]
        if (el) el.setAttribute('transform', `translate(${g.x} ${g.y}) rotate(${(g.offset + g.ratio * a * speed).toFixed(3)})`)
      })
    })
    return () => {
      unsub()
      io.disconnect()
    }
  }, [resolved, speed])

  return (
    <svg
      ref={svgRef}
      viewBox={box.join(' ')}
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {resolved.map((g, i) => (
        <g
          key={i}
          ref={(el) => (refs.current[i] = el)}
          transform={`translate(${g.x} ${g.y}) rotate(${g.offset})`}
        >
          <GearShape teeth={g.teeth} module={module} variant={variant} />
        </g>
      ))}
    </svg>
  )
}

/** Small self-spinning gear icon (CSS animation) — footer, buttons, loader. */
export function SpinningGear({ teeth = 10, className = '', slow = false }) {
  const d = useMemo(() => gearPath(teeth, 4, 0.35), [teeth])
  const R = (4 * teeth) / 2 + 4
  return (
    <svg viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`} className={className} aria-hidden="true" focusable="false">
      <g className={slow ? 'animate-spin-slow' : 'animate-spin-med'} style={{ transformOrigin: '0 0' }}>
        <path d={d} fillRule="evenodd" fill="currentColor" />
      </g>
    </svg>
  )
}
