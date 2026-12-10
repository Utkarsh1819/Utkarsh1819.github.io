import { useMemo, useState } from 'react'

/**
 * ILLUSTRATIVE Campbell diagram: natural-frequency branches (forward / backward whirl)
 * vs shaft speed, with the 1× excitation line and its critical-speed crossings.
 */
const W = 420
const H = 270
const PAD = { l: 44, r: 14, t: 16, b: 38 }
const RPM_MAX = 12000
const F_MAX = 300

const modes = [
  { id: '1F', label: 'Mode 1 FW', f0: 95, k: 0.0025, color: 'var(--cyan)' },
  { id: '1B', label: 'Mode 1 BW', f0: 95, k: -0.002, color: 'var(--cyan)', dash: '5 3' },
  { id: '2F', label: 'Mode 2 FW', f0: 210, k: 0.004, color: 'var(--steel)' },
  { id: '2B', label: 'Mode 2 BW', f0: 210, k: -0.003, color: 'var(--steel)', dash: '5 3' },
]
const ORDERS = [
  { n: 1, label: '1×', color: 'var(--accent)' },
  { n: 2, label: '2×', color: 'var(--accent)', faint: true },
]

const sx = (rpm) => PAD.l + (rpm / RPM_MAX) * (W - PAD.l - PAD.r)
const sy = (f) => H - PAD.b - (f / F_MAX) * (H - PAD.t - PAD.b)

export default function CampbellDiagram({ className = '' }) {
  const [hover, setHover] = useState(null)

  const crossings = useMemo(() => {
    const out = []
    modes.forEach((m) => {
      // n·rpm/60 = f0 + k·rpm  →  rpm = f0 / (n/60 − k)
      const rpm = m.f0 / (1 / 60 - m.k)
      if (rpm > 0 && rpm <= RPM_MAX) out.push({ rpm, f: rpm / 60, mode: m.label })
    })
    return out.sort((a, b) => a.rpm - b.rpm)
  }, [])

  const onMove = (e) => {
    const svg = e.currentTarget
    const pt = svg.createSVGPoint()
    pt.x = e.clientX
    pt.y = e.clientY
    const p = pt.matrixTransform(svg.getScreenCTM().inverse())
    const rpm = ((p.x - PAD.l) / (W - PAD.l - PAD.r)) * RPM_MAX
    setHover(rpm >= 0 && rpm <= RPM_MAX ? rpm : null)
  }

  return (
    <figure className={className}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none"
        role="img"
        aria-label={`Illustrative Campbell diagram. Critical speeds where the 1× line crosses natural frequencies at about ${crossings.map((c) => Math.round(c.rpm)).join(', ')} rpm.`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {/* grid */}
        {[0, 2000, 4000, 6000, 8000, 10000, 12000].map((r) => (
          <g key={r}>
            <line x1={sx(r)} x2={sx(r)} y1={sy(0)} y2={sy(F_MAX)} stroke="var(--line)" strokeDasharray="2 3" />
            <text x={sx(r)} y={sy(0) + 14} fontSize="9" fill="var(--muted)" textAnchor="middle" fontFamily="var(--font-mono)">{r / 1000}k</text>
          </g>
        ))}
        {[0, 50, 100, 150, 200, 250, 300].map((f) => (
          <g key={f}>
            <line x1={sx(0)} x2={sx(RPM_MAX)} y1={sy(f)} y2={sy(f)} stroke="var(--line)" strokeDasharray="2 3" />
            <text x={sx(0) - 6} y={sy(f) + 3} fontSize="9" fill="var(--muted)" textAnchor="end" fontFamily="var(--font-mono)">{f}</text>
          </g>
        ))}
        <text x={(W + PAD.l) / 2} y={H - 6} fontSize="9.5" fill="var(--muted)" textAnchor="middle" fontFamily="var(--font-mono)">Shaft speed (rpm)</text>
        <text x="10" y={H / 2} fontSize="9.5" fill="var(--muted)" textAnchor="middle" fontFamily="var(--font-mono)" transform={`rotate(-90 10 ${H / 2})`}>Frequency (Hz)</text>

        {/* excitation order lines */}
        {ORDERS.map((o) => {
          const end = Math.min(RPM_MAX, (F_MAX * 60) / o.n)
          return (
            <g key={o.n} opacity={o.faint ? 0.45 : 1}>
              <line x1={sx(0)} y1={sy(0)} x2={sx(end)} y2={sy((o.n * end) / 60)} stroke={o.color} strokeWidth={o.faint ? 1 : 1.8} />
              <text x={sx(end) - 4} y={sy((o.n * end) / 60) - 6} fontSize="10" fill={o.color} textAnchor="end" fontFamily="var(--font-mono)">{o.label}</text>
            </g>
          )
        })}

        {/* whirl branches */}
        {modes.map((m) => (
          <g key={m.id}>
            <line x1={sx(0)} y1={sy(m.f0)} x2={sx(RPM_MAX)} y2={sy(m.f0 + m.k * RPM_MAX)} stroke={m.color} strokeWidth="1.6" strokeDasharray={m.dash} />
            <text x={sx(RPM_MAX) - 2} y={sy(m.f0 + m.k * RPM_MAX) + (m.k > 0 ? -5 : 12)} fontSize="8.5" fill={m.color} textAnchor="end" fontFamily="var(--font-mono)">{m.label}</text>
          </g>
        ))}

        {/* critical speeds */}
        {crossings.map((c) => (
          <g key={c.mode} transform={`translate(${sx(c.rpm)} ${sy(c.f)})`}>
            <circle r="5" fill="none" stroke="var(--accent)" strokeWidth="1.5" style={{ animation: 'pulse-ring 1.8s ease-out infinite' }} />
            <circle r="4" fill="var(--accent)" />
            <line y1="6" y2={sy(0) - sy(c.f)} stroke="var(--accent)" strokeDasharray="2 2" opacity="0.6" />
          </g>
        ))}

        {/* hover probe */}
        {hover != null && (
          <g pointerEvents="none">
            <line x1={sx(hover)} x2={sx(hover)} y1={sy(0)} y2={sy(F_MAX)} stroke="var(--fg)" strokeWidth="0.8" opacity="0.6" />
            <rect x={Math.min(sx(hover) + 6, W - 120)} y={PAD.t + 2} width="112" height="34" rx="2" fill="var(--panel)" stroke="var(--line)" />
            <text x={Math.min(sx(hover) + 12, W - 114)} y={PAD.t + 16} fontSize="9" fill="var(--fg)" fontFamily="var(--font-mono)">{Math.round(hover)} rpm</text>
            <text x={Math.min(sx(hover) + 12, W - 114)} y={PAD.t + 29} fontSize="9" fill="var(--accent)" fontFamily="var(--font-mono)">1× = {(hover / 60).toFixed(1)} Hz</text>
          </g>
        )}
      </svg>
      <figcaption className="label-mono mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[0.6rem] text-muted">
        {crossings.map((c) => (
          <span key={c.mode} className="text-accent">● {c.mode}: {Math.round(c.rpm).toLocaleString()} rpm</span>
        ))}
        <span className="ml-auto rounded-sm border border-line px-1.5 py-0.5">Illustrative visual</span>
      </figcaption>
    </figure>
  )
}
