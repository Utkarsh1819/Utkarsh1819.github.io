import { useInView } from '../../hooks/useInViewOnce'

/**
 * Odometer counter: each digit is a wheel of 0–9 that rolls to its value once in view
 * (one CSS transform transition per wheel — no per-frame React renders).
 */
function Odometer({ value, decimals = 0, inView }) {
  const text = value.toFixed(decimals)
  return (
    <span className="odo font-mono text-[2.1rem] font-bold text-accent text-glow tabular-nums sm:text-[2.5rem]" aria-hidden="true">
      {[...text].map((ch, i) =>
        /\d/.test(ch) ? (
          <span
            key={i}
            className="odo-wheel"
            style={{ transform: `translateY(${inView ? -Number(ch) - 10 : 0}em)`, transitionDelay: `${(text.length - i) * 90}ms` }}
          >
            {[...Array(20)].map((_, k) => (
              <span key={k}>{k % 10}</span>
            ))}
          </span>
        ) : (
          <span key={i}>{ch}</span>
        ),
      )}
    </span>
  )
}

/** Digital machine readout: odometer wheels behind a glass window, with channel + unit labels. */
export function Readout({ value, decimals = 0, suffix, label, unit, index }) {
  const [ref, inView] = useInView({ threshold: 0.4 })
  return (
    <div ref={ref} className="brushed engraved relative rounded-md border border-line p-3 shadow-[var(--shadow)]">
      <div className="flex items-center justify-between">
        <span className="label-mono text-[0.6rem] text-muted">CH-{String(index + 1).padStart(2, '0')}</span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#38e07b] shadow-[0_0_6px_#38e07b]" />
          <span className="label-mono text-[0.6rem] text-muted">{unit}</span>
        </span>
      </div>
      <div className="mt-2 flex items-end gap-1 rounded-sm border border-black/40 bg-[#07090b] px-3 py-3 shadow-[inset_0_2px_8px_rgba(0,0,0,0.8)] light:bg-[#0c2846]">
        <Odometer value={value} decimals={decimals} inView={inView} />
        {suffix && <span className="font-mono text-2xl font-bold text-accent text-glow">{suffix}</span>}
        <span className="sr-only">
          {value}
          {suffix}
        </span>
      </div>
      <p className="mt-2 font-display text-sm font-semibold tracking-wide text-fg uppercase">{label}</p>
    </div>
  )
}

/** Semi-circular dial gauge for a 0–100 value. */
export function Dial({ value, label, size = 96 }) {
  const [ref, inView] = useInView({ threshold: 0.4 })
  const v = inView ? value : 0
  const angle = -120 + (v / 100) * 240
  // arc length for the 240° track at radius 38
  const R = 38
  const arc = (2 * Math.PI * R * 240) / 360
  const pt = (deg) => {
    const a = ((deg - 90) * Math.PI) / 180
    return `${(R * Math.cos(a)).toFixed(2)} ${(R * Math.sin(a)).toFixed(2)}`
  }
  const track = `M ${pt(-120)} A ${R} ${R} 0 1 1 ${pt(120)}`
  return (
    <div ref={ref} className="flex flex-col items-center" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={`${label} proficiency`}>
      <svg viewBox="-50 -50 100 88" width={size} height={size * 0.88} aria-hidden="true">
        <path d={track} fill="none" stroke="var(--line)" strokeWidth="6" strokeLinecap="round" />
        <path
          d={track}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={arc}
          strokeDashoffset={arc * (1 - v / 100)}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.2,.7,.2,1)' }}
        />
        {Array.from({ length: 9 }, (_, i) => -120 + i * 30).map((t) => (
          <line key={t} x1="0" y1="-30" x2="0" y2="-26" stroke="var(--muted)" strokeWidth="1" transform={`rotate(${t})`} />
        ))}
        <g style={{ transform: `rotate(${angle}deg)`, transition: 'transform 1.6s cubic-bezier(.34,1.56,.64,1)' }}>
          <path d="M -1.5 0 L 0 -28 L 1.5 0 Z" fill="var(--fg)" />
        </g>
        <circle r="3.5" fill="var(--steel)" />
        <text y="22" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)" fill="var(--fg)">
          {value}
        </text>
        <text y="32" textAnchor="middle" fontSize="5.5" letterSpacing="1" fontFamily="var(--font-mono)" fill="var(--muted)">
          AVG %
        </text>
      </svg>
    </div>
  )
}
