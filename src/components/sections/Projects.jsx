import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap } from '../../lib/smoothScroll'
import { AnimatePresence, m } from 'framer-motion'
import { projects } from '../../data/portfolio'
import { usePerf } from '../../lib/PerfContext'
import SceneCanvas from '../../three/SceneCanvas'
import { amplification, CRITICAL_RPM, FIN_TYPES } from '../../three/constants'
import RotorModeShape from '../visuals/RotorModeShape'
import Icon from '../ui/Icons'
import MetalCard, { Depth } from '../ui/MetalCard'
import SectionHeading from '../ui/SectionHeading'
import SparkButton from '../ui/SparkButton'
import { MetricTiles, ProjectChart } from './ProjectParts'

const ProjectModal = lazy(() => import('./ProjectModal'))
const HeatSinkView = lazy(() => import('../../three/scenes/HeatSinkView'))
const RotorView = lazy(() => import('../../three/scenes/RotorView'))

/* Illustrative relative values (plate fin = 1.00); tapered/dimpled match the study's headline results. */
const FIN_STATS = {
  plate: { rth: 1.0, dp: 1.0 },
  tapered: { rth: 1.04, dp: 0.73 },
  pin: { rth: 0.95, dp: 1.12 },
  dimpled: { rth: 0.88, dp: 1.26 },
}

function HeatSinkViewer({ visible }) {
  const perf = usePerf()
  const [fin, setFin] = useState('tapered')
  const s = FIN_STATS[fin]
  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm border border-line">
        <SceneCanvas
          scene={HeatSinkView}
          sceneProps={{ type: fin }}
          visible={visible}
          backdrop
          className="absolute inset-0"
          camera={{ position: [3.2, 2.4, 4.2], fov: 38 }}
          label={`Interactive 3D heat sink with ${FIN_TYPES[fin].label.toLowerCase()} fins, heat-map colouring and airflow streamlines`}
          fallback={<div className="label-mono grid h-full place-items-center text-muted">3D VIEWER UNAVAILABLE</div>}
        />
        {/* temperature legend */}
        <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-2">
          <span className="label-mono text-[0.55rem] text-muted">COOL</span>
          <span className="h-2 w-20 rounded-full" style={{ background: 'linear-gradient(90deg,#1a47d9,#3fb6ff,#ffd24a,#ff6b1a,#d91f0d)' }} />
          <span className="label-mono text-[0.55rem] text-muted">HOT</span>
        </div>
        <p className="label-mono pointer-events-none absolute bottom-2 left-3 text-[0.55rem] text-muted">{perf.mobile ? '68 × 40 × 23 MM · 3 m/s · 13.4 W' : 'DRAG TO ROTATE · 3 m/s · 13.4 W'}</p>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Fin type">
        {Object.entries(FIN_TYPES).map(([k, v]) => (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={fin === k}
            onClick={() => setFin(k)}
            className={`switch label-mono rounded-sm border px-3 py-1.5 text-[0.62rem] ${fin === k ? 'border-accent bg-accent text-on-accent' : 'border-line bg-panel2 text-muted hover:text-fg'}`}
          >
            {v.label}
          </button>
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-sm border border-line bg-bg/50 px-3 py-2">
          <dt className="label-mono text-[0.55rem] text-muted">R_th (REL.)</dt>
          <dd className="font-mono text-lg text-fg">{s.rth.toFixed(2)}</dd>
        </div>
        <div className="rounded-sm border border-line bg-bg/50 px-3 py-2">
          <dt className="label-mono text-[0.55rem] text-muted">ΔP (REL.)</dt>
          <dd className="font-mono text-lg text-fg">{s.dp.toFixed(2)}</dd>
        </div>
      </dl>
      <p className="label-mono mt-2 text-[0.55rem] text-muted">Relative to plate fin = 1.00 · illustrative visual</p>
    </div>
  )
}

/** Live vibration amplitude trace (canvas 2D, drawn from the shared ticker). */
function VibrationTrace({ rpmRef }) {
  const cv = useRef(null)
  useEffect(() => {
    const c = cv.current
    const g = c.getContext('2d')
    const N = 120
    const buf = new Float32Array(N)
    let head = 0
    let phase = 0
    let visible = false
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(c)
    const tick = (_, dms) => {
      if (!visible) return
      const rpm = rpmRef.current
      const H = Math.min(amplification(rpm), 12)
      phase += (dms / 1000) * (rpm / 60) * 0.35 * Math.PI * 2
      buf[head] = (H / 12) * Math.sin(phase)
      head = (head + 1) % N
      const w = c.width
      const h = c.height
      g.clearRect(0, 0, w, h)
      g.strokeStyle = 'rgba(140,160,180,.25)'
      g.beginPath()
      g.moveTo(0, h / 2)
      g.lineTo(w, h / 2)
      g.stroke()
      g.strokeStyle = H > 6 ? '#ff6b1a' : '#3fb6ff'
      g.lineWidth = 1.5
      g.beginPath()
      for (let i = 0; i < N; i++) {
        const v = buf[(head + i) % N]
        const x = (i / (N - 1)) * w
        const y = h / 2 - v * (h / 2 - 2)
        i ? g.lineTo(x, y) : g.moveTo(x, y)
      }
      g.stroke()
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      io.disconnect()
    }
  }, [rpmRef])
  return <canvas ref={cv} width="240" height="48" className="h-12 w-full" aria-hidden="true" />
}

function RotorViewer({ visible }) {
  const rpmRef = useRef(3000)
  const [rpm, setRpm] = useState(3000)
  const H = amplification(rpm)
  const r = rpm / CRITICAL_RPM
  const status = Math.abs(r - 1) < 0.08 ? 'RESONANCE' : Math.abs(r - 1) < 0.2 ? 'APPROACHING CRITICAL' : r > 1 ? 'SUPERCRITICAL' : 'SUBCRITICAL'
  const danger = status === 'RESONANCE'
  return (
    <div>
      <div className={`relative aspect-[4/3] overflow-hidden rounded-sm border transition-colors ${danger ? 'border-accent' : 'border-line'}`}>
        <SceneCanvas
          scene={RotorView}
          sceneProps={{ rpmRef }}
          visible={visible}
          backdrop
          className="absolute inset-0"
          camera={{ position: [0, 0.8, 5.4], fov: 38 }}
          label="3D rotor shaft with three discs whirling in its first bending mode"
          fallback={<div className="p-4"><RotorModeShape /></div>}
        />
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-sm border border-line bg-bg/70 px-2 py-1 backdrop-blur-sm">
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 rounded-full ${Math.abs(r - 1) < 0.2 ? 'bg-accent shadow-[0_0_10px_var(--accent)] motion-safe:animate-[blink_0.5s_steps(1)_infinite]' : 'bg-[#38e07b]/70'}`}
          />
          <p className={`label-mono text-[0.58rem] ${danger ? 'text-accent' : 'text-cyan'}`}>{status}</p>
        </div>
        <p className="label-mono pointer-events-none absolute bottom-2 left-3 text-[0.55rem] text-muted">MODE 1 · FREE–FREE · BEARINGS AT NODES</p>
      </div>
      <div className="mt-3 rounded-sm border border-line bg-bg/50 px-2 pt-1">
        <p className="label-mono text-[0.5rem] text-muted">VIBRATION AMPLITUDE · BEARING 1 (LIVE)</p>
        <VibrationTrace rpmRef={rpmRef} />
      </div>
      <label htmlFor="rpm" className="label-mono mt-3 flex items-center justify-between text-[0.62rem] text-fg">
        <span>SHAFT SPEED</span>
        <span className="text-accent">{rpm.toLocaleString()} RPM</span>
      </label>
      <input
        id="rpm"
        type="range"
        min={0}
        max={12000}
        step={50}
        value={rpm}
        onChange={(e) => {
          const v = Number(e.target.value)
          setRpm(v)
          rpmRef.current = v
        }}
        className="mt-2 w-full accent-[var(--accent)]"
        aria-valuetext={`${rpm} rpm, ${status.toLowerCase()}`}
      />
      <div className="label-mono mt-1 flex justify-between text-[0.5rem] text-muted">
        <span>0</span>
        <span className="text-accent">▲ CRITICAL {CRITICAL_RPM.toLocaleString()}</span>
        <span>12k</span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-sm border border-line bg-bg/50 px-3 py-2">
          <dt className="label-mono text-[0.55rem] text-muted">SPEED RATIO Ω/ωn</dt>
          <dd className="font-mono text-lg text-fg">{r.toFixed(2)}</dd>
        </div>
        <div className="rounded-sm border border-line bg-bg/50 px-3 py-2">
          <dt className="label-mono text-[0.55rem] text-muted">AMPLIFICATION</dt>
          <dd className={`font-mono text-lg ${danger ? 'text-accent' : 'text-fg'}`}>×{Math.min(H, 99).toFixed(1)}</dd>
        </div>
      </dl>
      <p className="label-mono mt-2 text-[0.55rem] text-muted">ζ = 0.06 · single-mode response · illustrative visual</p>
    </div>
  )
}

function FlipCard({ p, i, onOpen }) {
  const [flipped, setFlipped] = useState(false)
  const reduced = usePerf().reduced
  const face = 'col-start-1 row-start-1 [backface-visibility:hidden] [-webkit-backface-visibility:hidden]'
  return (
    <div style={{ perspective: '1800px' }}>
      <div
        className="grid transition-transform duration-700 ease-[cubic-bezier(.3,.7,.2,1)]"
        style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'none', transitionDuration: reduced ? '0ms' : undefined }}
      >
        {/* FRONT */}
        <MetalCard as="article" className={`${face} overflow-hidden`} hollow aria-labelledby={`${p.id}-title`} inert={flipped}>
          <div className="grid lg:grid-cols-2">
            <div className={`brushed p-6 sm:p-8 ${i % 2 ? 'lg:order-2' : ''}`}>
              <Depth z={14}>
                <p className="label-mono text-cyan">
                  {p.dwg} // PROJECT {String(i + 1).padStart(2, '0')}
                </p>
              </Depth>
              <Depth z={36}>
                <h3 id={`${p.id}-title`} className="mt-3 font-display text-2xl leading-tight font-bold text-fg sm:text-3xl">
                  {p.title}
                </h3>
              </Depth>
              <Depth z={24} as="ul" className="mt-4 flex flex-wrap gap-2" aria-label="Tags">
                {p.tags.map((t) => (
                  <li key={t} className="label-mono rounded-sm border border-accent/50 bg-accent/10 px-2 py-1 text-[0.6rem] text-accent">
                    {t}
                  </li>
                ))}
              </Depth>
              <Depth z={16}>
                <p className="mt-5 text-fg/90">{p.short}</p>
              </Depth>
              <Depth z={28} className="mt-6">
                <MetricTiles metrics={p.metrics} />
              </Depth>
              <div className="mt-7 flex flex-wrap gap-3">
                <SparkButton onClick={() => setFlipped(true)} variant="secondary">
                  Flip for details ↻
                </SparkButton>
                <SparkButton onClick={() => onOpen(p)} aria-haspopup="dialog">
                  View details <Icon name="arrow" />
                </SparkButton>
              </div>
            </div>
            <div className={`border-t border-line p-5 sm:p-7 lg:border-t-0 ${i % 2 ? 'lg:order-1 lg:border-r' : 'lg:border-l'}`}>
              <p className="label-mono mb-3 text-[0.6rem] text-muted">
                FIG. {i + 1}.1 — {p.visual === 'pareto' ? 'INTERACTIVE HEAT SINK · HEAT MAP + AIRFLOW' : 'LIVE MODE SHAPE · RPM SWEEP'}
              </p>
              {p.visual === 'pareto' ? <HeatSinkViewer visible={!flipped} /> : <RotorViewer visible={!flipped} />}
            </div>
          </div>
        </MetalCard>

        {/* BACK */}
        <MetalCard
          as="article"
          className={`${face} overflow-hidden`}
          baseTransform="rotateY(180deg)"
          maxTilt={2.5}
          aria-label={`${p.title} — details`}
          inert={!flipped}
        >
          <div className="grid h-full gap-6 p-6 sm:p-8 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="label-mono text-cyan">{p.dwg} // DETAIL — REAR FACE</p>
              <h3 className="mt-3 font-display text-xl font-bold text-fg sm:text-2xl">{p.title}</h3>
              <ol className="mt-5 space-y-3">
                {p.points.map((pt, k) => (
                  <li key={k} className="grid grid-cols-[auto_1fr] gap-3 text-sm leading-relaxed">
                    <span className="font-mono text-cyan">{k + 1}.</span>
                    <span className="text-fg/90">{pt}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-7 flex flex-wrap gap-3">
                <SparkButton onClick={() => setFlipped(false)} variant="secondary">
                  ↺ Flip back
                </SparkButton>
                <SparkButton onClick={() => onOpen(p)} aria-haspopup="dialog">
                  View details <Icon name="arrow" />
                </SparkButton>
              </div>
            </div>
            <div className="rounded-sm border border-line bg-bg/50 p-4">
              <p className="label-mono mb-3 text-[0.6rem] text-muted">{p.visual === 'pareto' ? 'PARETO FRONT, R_th vs ΔP' : 'CAMPBELL DIAGRAM'}</p>
              {flipped && <ProjectChart project={p} withModeShape={false} />}
            </div>
          </div>
        </MetalCard>
      </div>
    </div>
  )
}

export default function Projects() {
  const [open, setOpen] = useState(null)
  return (
    <section id="projects" aria-labelledby="projects-title" className="relative scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading index={5} label="PROJECTS" title="Analysis & design work" kicker="Interact with each model, flip a card for the details, or open the full drawing sheet." />
        <div className="space-y-12">
          {projects.map((p, i) => (
            <m.div key={p.id} id={`proj-${p.id}`} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.6 }}>
              <FlipCard p={p} i={i} onOpen={setOpen} />
            </m.div>
          ))}
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <Suspense fallback={null}>
            <ProjectModal project={open} index={projects.indexOf(open)} onClose={() => setOpen(null)} />
          </Suspense>
        )}
      </AnimatePresence>
    </section>
  )
}
