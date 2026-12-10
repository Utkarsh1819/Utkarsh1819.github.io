import { useEffect, useRef, useState } from 'react'
import { m } from 'framer-motion'
import { profile, projects, site } from '../../data/portfolio'
import Icon from '../ui/Icons'
import { MetricTiles, ProjectChart } from './ProjectParts'
import { pauseScroll, resumeScroll } from '../../lib/smoothScroll'

const ZONES_X = ['1', '2', '3', '4', '5', '6']
const ZONES_Y = ['A', 'B', 'C', 'D']

function ImageSlot({ src, caption, n }) {
  const [failed, setFailed] = useState(false)
  return (
    <figure className="overflow-hidden rounded-sm border border-line bg-bg/50">
      {failed ? (
        <div className="label-mono grid aspect-video place-items-center p-4 text-center text-[0.6rem] text-muted">
          IMAGE SLOT — add {src} to /public
        </div>
      ) : (
        <div className="laser-cut-wrap" style={{ '--laser-delay': `${0.55 + n * 0.15}s` }}>
          <img
            src={src}
            alt={caption}
            loading="lazy"
            decoding="async"
            width="640"
            height="360"
            className="laser-cut aspect-video w-full object-cover"
            onError={() => setFailed(true)}
          />
        </div>
      )}
      <figcaption className="label-mono flex items-center gap-2 border-t border-line px-3 py-2 text-[0.6rem] text-muted">
        <Icon name="image" className="h-3.5 w-3.5 text-cyan" /> DETAIL {String.fromCharCode(64 + n)} — {caption}
      </figcaption>
    </figure>
  )
}

/** Engineering drawing sheet: zoned border frame, content, and a title block. */
export default function ProjectModal({ project: p, index, onClose }) {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)

  useEffect(() => {
    const prev = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    pauseScroll()
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') {
        const f = dialogRef.current.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      resumeScroll()
      document.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [onClose])

  const today = new Date().toISOString().slice(0, 10)

  return (
    <m.div
      data-lenis-prevent className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/70 p-2 backdrop-blur-sm sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <m.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        // drawing sheet unfolds from its top fold, overshoots flat, settles
        initial={{ opacity: 0, rotateX: -80, scaleY: 0.35, transformPerspective: 1400, originY: 0 }}
        animate={{ opacity: 1, rotateX: [-80, 12, 0], scaleY: [0.35, 1, 1], transformPerspective: 1400, originY: 0 }}
        exit={{ opacity: 0, rotateX: -30, scaleY: 0.8, transition: { duration: 0.25 } }}
        transition={{ duration: 0.7, times: [0, 0.6, 1], ease: [0.3, 0.7, 0.2, 1] }}
        className="relative my-auto w-full max-w-5xl bg-bg text-fg shadow-2xl"
        style={{
          backgroundImage:
            'linear-gradient(var(--grid-minor) 1px, transparent 1px), linear-gradient(90deg, var(--grid-minor) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        {/* outer frame with zone markers */}
        <div className="pointer-events-none absolute inset-0 border-2 border-cyan/70" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden="true">
          <div className="absolute inset-x-6 top-0 flex h-5 justify-around">
            {ZONES_X.map((z) => (
              <span key={z} className="font-mono text-[0.6rem] leading-5 text-cyan/80">{z}</span>
            ))}
          </div>
          <div className="absolute inset-y-6 left-0 flex w-5 flex-col justify-around">
            {ZONES_Y.map((z) => (
              <span key={z} className="text-center font-mono text-[0.6rem] text-cyan/80">{z}</span>
            ))}
          </div>
        </div>

        <div className="relative m-2 border border-cyan/50 sm:m-5">
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close drawing sheet"
            className="switch absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-sm border border-line bg-panel2 text-fg hover:border-accent hover:text-accent"
          >
            <Icon name="close" />
          </button>

          <div className="p-5 pr-14 sm:p-8 sm:pr-16">
            <p className="label-mono text-cyan">{p.dwg} // DETAIL SHEET</p>
            <h2 id="modal-title" className="mt-2 font-display text-2xl leading-tight font-bold sm:text-3xl">
              {p.title}
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {p.tags.map((t) => (
                <li key={t} className="label-mono rounded-sm border border-accent/50 bg-accent/10 px-2 py-1 text-[0.6rem] text-accent">{t}</li>
              ))}
            </ul>
          </div>

          <div className="grid gap-6 px-5 pb-6 sm:px-8 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="label-mono mb-3 text-muted">GENERAL NOTES</p>
              <ol className="space-y-3">
                {p.points.map((pt, i) => (
                  <li key={i} className="grid grid-cols-[auto_1fr] gap-3 text-sm leading-relaxed">
                    <span className="font-mono text-cyan">{i + 1}.</span>
                    <span className="text-fg/90">{pt}</span>
                  </li>
                ))}
              </ol>
              <p className="label-mono mt-6 mb-3 text-muted">KEY RESULTS</p>
              <MetricTiles metrics={p.metrics} />
            </div>
            <div className="rounded-sm border border-line bg-panel/60 p-4">
              <p className="label-mono mb-3 text-[0.6rem] text-muted">SECTION VIEW — ANALYSIS</p>
              <ProjectChart project={p} large />
            </div>
          </div>

          <div className="px-5 pb-6 sm:px-8">
            <p className="label-mono mb-3 text-muted">DETAIL VIEWS — SIMULATION SCREENSHOTS</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {p.images.map((img, i) => (
                <ImageSlot key={img.src} {...img} n={i + 1} />
              ))}
            </div>
          </div>

          {/* title block */}
          <div className="flex justify-end border-t border-cyan/50">
            <table className="w-full font-mono text-[0.62rem] sm:w-auto sm:min-w-[460px]">
              <caption className="sr-only">Drawing title block</caption>
              <tbody className="[&_td]:border-l [&_td]:border-cyan/50 [&_td]:px-2.5 [&_td]:py-1.5 [&_tr+tr]:border-t [&_tr+tr]:border-cyan/50">
                <tr>
                  <td colSpan={3} className="font-display text-sm font-bold tracking-wide text-fg uppercase">
                    {p.title}
                  </td>
                </tr>
                <tr>
                  <td><span className="text-muted">DRAWN</span><br />{profile.name.toUpperCase()}</td>
                  <td><span className="text-muted">DWG NO.</span><br /><span className="text-accent">{p.dwg}</span></td>
                  <td><span className="text-muted">REV</span><br />{site.revision.replace('REV ', '')}</td>
                </tr>
                <tr>
                  <td><span className="text-muted">MATERIAL</span><br />{p.material}</td>
                  <td><span className="text-muted">SCALE</span><br />NTS</td>
                  <td><span className="text-muted">SHEET</span><br />{index + 1} OF {projects.length}</td>
                </tr>
                <tr>
                  <td colSpan={2}><span className="text-muted">INSTITUTION</span><br />VIT VELLORE — SCHOOL OF MECHANICAL ENGG.</td>
                  <td><span className="text-muted">DATE</span><br />{today}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </m.div>
    </m.div>
  )
}
