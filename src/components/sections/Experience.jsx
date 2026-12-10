import { lazy, useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence } from 'framer-motion'
import { gsap } from '../../lib/smoothScroll'
import { m } from 'framer-motion'
import { experience } from '../../data/portfolio'
import SceneCanvas from '../../three/SceneCanvas'
import FrancisTurbine from '../visuals/FrancisTurbine'
import MetalCard, { Depth } from '../ui/MetalCard'
import SectionHeading from '../ui/SectionHeading'

/** Full-size certificate viewer (Esc / backdrop click closes; focus returns to the opener). */
function CertificateViewer({ cert, onClose }) {
  const close = useRef(null)
  useEffect(() => {
    const prev = document.activeElement
    close.current?.focus()
    const key = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    const o = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', key)
      document.documentElement.style.overflow = o
      prev?.focus?.()
    }
  }, [onClose])
  return createPortal(
    <m.div
      role="dialog"
      aria-modal="true"
      aria-label={cert.title}
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <m.figure
        className="relative flex max-h-full flex-col items-center"
        initial={{ rotateX: -70, opacity: 0, transformPerspective: 1200, originY: 0 }}
        animate={{ rotateX: 0, opacity: 1 }}
        exit={{ rotateX: -40, opacity: 0 }}
        transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <img src={cert.src} alt={cert.title} width={cert.width} height={cert.height} className="max-h-[82vh] w-auto rounded-sm border border-line shadow-2xl" />
        <figcaption className="mt-3 flex flex-wrap items-center justify-center gap-3">
          <span className="label-mono text-[0.65rem] text-muted">{cert.title}</span>
          <a href={cert.src} target="_blank" rel="noreferrer" className="label-mono cnc-link text-[0.65rem] text-cyan">
            OPEN FULL SIZE ↗
          </a>
          <button ref={close} type="button" onClick={onClose} className="label-mono rounded-sm border border-line px-3 py-1 text-[0.65rem] text-fg hover:border-accent hover:text-accent">
            CLOSE ✕
          </button>
        </figcaption>
      </m.figure>
    </m.div>,
    document.body,
  )
}

/** Certificate attached to the inspection report: thumbnail + stamp, opens the viewer. */
function CertificateAttachment({ cert }) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  return (
    <>
      <p className="label-mono mt-7 mb-3 text-muted">ATTACHMENT A — TRAINING CERTIFICATE</p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="group grid w-full grid-cols-[96px_1fr] items-center gap-4 rounded-sm border border-line bg-bg/40 p-3 text-left transition-colors hover:border-accent sm:grid-cols-[120px_1fr]"
      >
        <span className="laser-cut-wrap block overflow-hidden rounded-sm border border-line" style={{ '--laser-delay': '0.2s' }}>
          <img src={cert.thumb} alt="" width={120} height={160} loading="lazy" decoding="async" className="laser-cut block aspect-[3/4] w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />
        </span>
        <span className="block">
          <span className="block text-sm font-semibold text-fg">{cert.title}</span>
          <span className="label-mono mt-2 block text-[0.6rem] text-muted">ISSUED {cert.issued.toUpperCase()} · HR &amp; TRAINING DEPT.</span>
          <span className="mt-3 flex flex-wrap items-center gap-3">
            <span className="label-mono rounded-sm border border-[#38e07b] px-2 py-0.5 text-[0.6rem] text-[#38e07b] light:border-[#118a45] light:text-[#118a45]">
              PERFORMANCE: {cert.performance.toUpperCase()}
            </span>
            <span className="label-mono cnc-link text-[0.65rem] text-cyan">VIEW CERTIFICATE →</span>
          </span>
        </span>
      </button>
      <AnimatePresence>{open && <CertificateViewer cert={cert} onClose={close} />}</AnimatePresence>
    </>
  )
}

const TurbineView = lazy(() => import('../../three/scenes/TurbineView'))

/** Generator speed gauge (DOM, driven by the shared ticker). */
function GeneratorGauge({ speedRef }) {
  const needle = useRef(null)
  const val = useRef(null)
  useEffect(() => {
    let shown = -1
    const tick = () => {
      const rpm = Math.round((speedRef.current ?? 0) * 250) // 250 rpm synchronous speed at speed 1
      if (rpm === shown || !needle.current) return
      shown = rpm
      needle.current.style.transform = `rotate(${(-120 + Math.min(rpm / 400, 1) * 240).toFixed(1)}deg)`
      val.current.textContent = String(rpm).padStart(3, '0')
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [speedRef])
  return (
    <div className="pointer-events-none absolute right-2 bottom-2 flex items-center gap-2 rounded-sm border border-line bg-bg/75 px-2 py-1.5 backdrop-blur-sm">
      <svg viewBox="-20 -20 40 30" className="h-8 w-10" aria-hidden="true">
        <path d="M-15.6 9A18 18 0 1 1 15.6 9" fill="none" stroke="var(--line)" strokeWidth="3" />
        <path d="M10.3 -14.7A18 18 0 0 1 15.6 9" fill="none" stroke="var(--accent)" strokeWidth="3" />
        <g ref={needle} style={{ transform: 'rotate(-120deg)', transformOrigin: '0 0' }}>
          <line x1="0" y1="0" x2="0" y2="-15" stroke="var(--fg)" strokeWidth="1.6" />
        </g>
        <circle r="2.2" fill="var(--accent)" />
      </svg>
      <div>
        <p className="label-mono text-[0.5rem] text-muted">GEN. SHAFT</p>
        <p className="font-mono text-sm text-accent tabular-nums">
          <span ref={val}>000</span> <span className="text-[0.6rem] text-muted">RPM</span>
        </p>
      </div>
    </div>
  )
}

export default function Experience() {
  // wicket gates open as the turbine scrolls into view → the generator spins up
  const aside = useRef(null)
  const open = useRef(0)
  const gen = useRef(0)
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(open, { current: 1, ease: 'none', scrollTrigger: { trigger: aside.current, start: 'top 85%', end: 'top 30%', scrub: true } })
    })
    return () => ctx.revert()
  }, [])
  return (
    <section id="experience" aria-labelledby="experience-title" className="relative scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading index={4} label="EXPERIENCE" title="Field inspection log" />
        {experience.map((x) => (
          <div key={x.company} className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
            <m.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.6 }}>
              <MetalCard as="article" className="overflow-hidden" maxTilt={3}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bg/40 px-6 py-3">
                  <p className="label-mono text-accent">MAINTENANCE LOG // INSPECTION REPORT</p>
                  <p className="label-mono text-muted">REPORT NO. {x.reportNo}</p>
                </div>
                <div className="p-6 sm:p-8">
                  <Depth z={30} className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="font-display text-2xl font-bold text-fg">{x.company}</h3>
                      <p className="mt-1 text-muted">{x.site}</p>
                    </div>
                    <div className="label-mono -rotate-6 rounded-sm border-2 border-[#38e07b] px-3 py-1.5 text-[#38e07b] light:border-[#118a45] light:text-[#118a45]">
                      ✓ COMPLETED
                    </div>
                  </Depth>
                  <Depth z={18} as="dl" className="mt-6 grid gap-px overflow-hidden rounded-sm border border-line bg-line sm:grid-cols-3">
                    {[
                      ['ROLE', x.role],
                      ['PERIOD', x.period],
                      ['FACILITY', 'Hydroelectric power plant'],
                    ].map(([k, v]) => (
                      <div key={k} className="bg-panel px-4 py-3">
                        <dt className="label-mono text-[0.6rem] text-muted">{k}</dt>
                        <dd className="mt-1 text-sm text-fg">{v}</dd>
                      </div>
                    ))}
                  </Depth>
                  <p className="label-mono mt-7 mb-3 text-muted">LOG ENTRIES</p>
                  <ol className="divide-y divide-line rounded-sm border border-line">
                    {x.points.map((p, i) => (
                      <m.li
                        key={i}
                        initial={{ opacity: 0, x: -12 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: i * 0.06 }}
                        className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[auto_1fr_auto]"
                      >
                        <span className="font-mono text-xs text-cyan">{String(i + 1).padStart(3, '0')}</span>
                        <span className="text-sm leading-relaxed text-fg/90">{p}</span>
                        <span className="label-mono col-start-2 text-[0.6rem] text-[#38e07b] sm:col-start-3 light:text-[#118a45]">OK ✓</span>
                      </m.li>
                    ))}
                  </ol>
                  {x.certificate && <CertificateAttachment cert={x.certificate} />}
                  <p className="label-mono mt-5 text-[0.6rem] text-muted">INSPECTED BY: U. SHRIVASTAVA · SAFETY PRACTICES OBSERVED · DOC. FILED</p>
                </div>
              </MetalCard>
            </m.div>

            <m.aside ref={aside} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.7 }} className="lg:sticky lg:top-24" aria-label="Francis turbine runner model">
              <MetalCard className="p-4" hollow>
                <p className="label-mono text-[0.6rem] text-cyan">FIG. 4.1 — FRANCIS TURBINE · CUT-AWAY SPIRAL CASING</p>
                <SceneCanvas
                  scene={TurbineView}
                  sceneProps={{ openRef: open, generatorRef: gen }}
                  backdrop
                  className="relative mt-2 aspect-square w-full"
                  camera={{ position: [0, 2.6, 6.4], fov: 38 }}
                  label="3D Francis turbine in a cut-away spiral casing: water flows through the wicket gates and turns the runner and generator"
                  fallback={<FrancisTurbine className="mx-auto w-full max-w-[280px]" />}
                >
                  <GeneratorGauge speedRef={gen} />
                </SceneCanvas>
                <p className="mt-2 rounded-sm bg-bg/70 p-2 text-xs leading-relaxed text-muted">
                  Water spirals in through the casing and guide vanes, turns the curved runner blades, and leaves axially through the draft tube.
                </p>
              </MetalCard>
            </m.aside>
          </div>
        ))}
      </div>
    </section>
  )
}
