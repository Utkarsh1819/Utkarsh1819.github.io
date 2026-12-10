import { useEffect, useMemo, useRef, useState } from 'react'

/** Free–free Euler–Bernoulli beam mode shapes (βL, σ) for the first two bending modes. */
const MODES = [
  { name: 'Mode 1', beta: 4.73004, sigma: 0.982502, freq: '1st bending' },
  { name: 'Mode 2', beta: 7.85320, sigma: 1.000777, freq: '2nd bending' },
]
const phi = (xi, { beta, sigma }) =>
  Math.cosh(beta * xi) + Math.cos(beta * xi) - sigma * (Math.sinh(beta * xi) + Math.sin(beta * xi))

const X0 = 30
const X1 = 370
const Y = 62
const N = 60
const DISCS = [0.28, 0.5, 0.72]

export default function RotorModeShape({ className = '' }) {
  const [mode, setMode] = useState(0)
  const shaftRef = useRef(null)
  const lineRef = useRef(null)
  const discRefs = useRef([])
  const wrapRef = useRef(null)

  const shape = useMemo(() => {
    const m = MODES[mode]
    const vals = Array.from({ length: N + 1 }, (_, i) => phi(i / N, m))
    const max = Math.max(...vals.map(Math.abs))
    return vals.map((v) => v / max)
  }, [mode])

  const nodes = useMemo(() => {
    const out = []
    for (let i = 0; i < N; i++) if (Math.sign(shape[i]) !== Math.sign(shape[i + 1])) out.push((i + 0.5) / N)
    return out
  }, [shape])

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let visible = true
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    if (wrapRef.current) io.observe(wrapRef.current)
    const render = (amp) => {
      const pts = shape.map((v, i) => `${(X0 + (i / N) * (X1 - X0)).toFixed(1)} ${(Y + v * amp).toFixed(2)}`)
      const d = `M ${pts.join(' L ')}`
      shaftRef.current?.setAttribute('d', d)
      lineRef.current?.setAttribute('d', d)
      DISCS.forEach((p, k) => {
        const idx = Math.round(p * N)
        const x = X0 + p * (X1 - X0)
        // slope → disc tilt
        const slope = ((shape[idx + 1] - shape[idx - 1]) * amp) / (((2 / N) * (X1 - X0)) || 1)
        const ang = (Math.atan(slope) * 180) / Math.PI
        discRefs.current[k]?.setAttribute('transform', `translate(${x} ${Y + shape[idx] * amp}) rotate(${ang.toFixed(2)})`)
      })
    }
    if (reduced) {
      render(22)
      return () => io.disconnect()
    }
    const start = performance.now()
    const loop = (now) => {
      if (visible) render(24 * Math.sin(((now - start) / 1000) * Math.PI * 2 * (mode === 0 ? 0.9 : 1.4)))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [shape, mode])

  return (
    <figure ref={wrapRef} className={className}>
      <svg viewBox="0 0 400 124" className="w-full" role="img" aria-label={`Animated ${MODES[mode].freq} mode shape of a free–free rotor shaft`}>
        <defs>
          <linearGradient id="shaft-steel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#eef1f4" />
            <stop offset="0.45" stopColor="var(--steel)" />
            <stop offset="1" stopColor="#3b424b" />
          </linearGradient>
        </defs>
        {/* undeformed centreline */}
        <path d={`M ${X0 - 14} ${Y} H ${X1 + 14}`} stroke="var(--cyan)" strokeWidth="0.8" strokeDasharray="10 3 2 3" opacity="0.7" />
        <path ref={shaftRef} fill="none" stroke="url(#shaft-steel)" strokeWidth="9" strokeLinecap="round" />
        <path ref={lineRef} fill="none" stroke="var(--accent)" strokeWidth="1" opacity="0.9" />
        {DISCS.map((p, k) => (
          <g key={p} ref={(el) => (discRefs.current[k] = el)} transform={`translate(${X0 + p * (X1 - X0)} ${Y})`}>
            <rect x="-5" y="-26" width="10" height="52" rx="1.5" fill="var(--panel2)" stroke="var(--steel)" strokeWidth="1.2" />
            <rect x="-1" y="-26" width="2" height="52" fill="var(--accent)" opacity="0.5" />
          </g>
        ))}
        {nodes.map((n) => (
          <g key={n} transform={`translate(${X0 + n * (X1 - X0)} ${Y})`}>
            <circle r="4" fill="none" stroke="var(--cyan)" strokeWidth="1.2" />
            <text y="40" fontSize="8" fontFamily="var(--font-mono)" fill="var(--cyan)" textAnchor="middle">NODE</text>
          </g>
        ))}
        <text x={X0 - 14} y="14" fontSize="8" fontFamily="var(--font-mono)" fill="var(--muted)">FREE–FREE · {MODES[mode].freq.toUpperCase()}</text>
      </svg>
      <div className="mt-2 flex items-center gap-2" role="group" aria-label="Choose mode shape">
        {MODES.map((m, i) => (
          <button
            key={m.name}
            type="button"
            onClick={() => setMode(i)}
            aria-pressed={mode === i}
            className={`label-mono switch rounded-sm border px-2.5 py-1 text-[0.6rem] ${mode === i ? 'border-accent bg-accent text-on-accent' : 'border-line bg-panel2 text-muted hover:text-fg'}`}
          >
            {m.name}
          </button>
        ))}
        <span className="label-mono ml-auto text-[0.6rem] text-muted">Analytical beam modes · illustrative</span>
      </div>
    </figure>
  )
}
