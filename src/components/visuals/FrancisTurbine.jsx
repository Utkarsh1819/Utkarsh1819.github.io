import { useMemo } from 'react'

/**
 * Plan view of a Francis turbine: spiral casing + stay vanes (static),
 * runner with curved blades spinning inside.
 */
export default function FrancisTurbine({ className = '' }) {
  const spiral = useMemo(() => {
    const pts = []
    for (let i = 0; i <= 64; i++) {
      const th = (i / 64) * Math.PI * 2 * 0.98
      const r = 74 + 34 * (1 - i / 64)
      pts.push(`${(r * Math.cos(th)).toFixed(1)} ${(r * Math.sin(th)).toFixed(1)}`)
    }
    return `M ${pts.join(' L ')}`
  }, [])
  const vanes = Array.from({ length: 16 }, (_, i) => (i / 16) * 360)
  const blades = Array.from({ length: 13 }, (_, i) => (i / 13) * 360)

  return (
    <svg viewBox="-130 -130 260 260" className={className} role="img" aria-label="Animated plan view of a Francis turbine runner">
      <defs>
        <radialGradient id="ft-hub" cx="40%" cy="35%">
          <stop offset="0" stopColor="#f2f4f6" />
          <stop offset="0.5" stopColor="var(--steel)" />
          <stop offset="1" stopColor="#3b424b" />
        </radialGradient>
      </defs>
      {/* spiral casing */}
      <path d={spiral} fill="none" stroke="var(--cyan)" strokeWidth="1.5" opacity="0.8" />
      <path d="M 108 -2 L 128 -2 M 74 -2 L 74 -40 L 128 -40" fill="none" stroke="var(--cyan)" strokeWidth="1.5" opacity="0.8" />
      <text x="96" y="-46" fontSize="7" fontFamily="var(--font-mono)" fill="var(--cyan)" textAnchor="middle">INLET</text>
      {/* stay / guide vanes */}
      {vanes.map((a) => (
        <ellipse key={a} cx="64" cy="0" rx="7" ry="2" fill="var(--panel2)" stroke="var(--muted)" strokeWidth="0.8" transform={`rotate(${a}) rotate(28 64 0)`} />
      ))}
      <circle r="56" fill="none" stroke="var(--line)" strokeWidth="1" strokeDasharray="3 3" />
      {/* runner */}
      <g style={{ animation: 'spin 5s linear infinite', transformOrigin: '0 0' }}>
        <circle r="52" fill="var(--panel)" stroke="var(--steel)" strokeWidth="2" />
        {blades.map((a) => (
          <path
            key={a}
            d="M 16 0 C 28 -2, 40 -14, 51 -22"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3.2"
            strokeLinecap="round"
            transform={`rotate(${a})`}
          />
        ))}
        <circle r="18" fill="url(#ft-hub)" stroke="#2a2f35" />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx="10" cy="0" r="1.8" fill="#2a2f35" transform={`rotate(${a})`} />
        ))}
      </g>
      <path d="M -125 0 H -60 M 0 -125 V -60" stroke="var(--cyan)" strokeWidth="0.6" strokeDasharray="8 3 2 3" opacity="0.6" />
    </svg>
  )
}
