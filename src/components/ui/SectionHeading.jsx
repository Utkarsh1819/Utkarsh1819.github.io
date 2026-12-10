import { useEffect, useRef } from 'react'
import { m } from 'framer-motion'
import { gsap } from '../../lib/smoothScroll'

/** Interlocking gear-tooth edge of a door half (SVG path in a 100 × 100 box, stretched). */
const TEETH = 8
function doorPath(left) {
  const h = 100 / TEETH
  let d = left ? 'M0 0H92' : 'M100 0H8'
  for (let i = 0; i < TEETH; i++) {
    const y = i * h
    d += left ? `L92 ${y + h * 0.2}L100 ${y + h * 0.3}L100 ${y + h * 0.7}L92 ${y + h * 0.8}` : `L8 ${y + h * 0.2}L0 ${y + h * 0.3}L0 ${y + h * 0.7}L8 ${y + h * 0.8}`
  }
  return d + (left ? 'L92 100H0Z' : 'L8 100H100Z')
}
const DOOR_L = doorPath(true)
const DOOR_R = doorPath(false)

/** Two gear-toothed door halves that rotate and slide apart (scrubbed by scroll) to reveal the heading. */
function GearDoors() {
  const root = useRef(null)
  useEffect(() => {
    const el = root.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el && (el.style.display = 'none')
      return
    }
    const [l, r] = el.children
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el.parentElement, start: 'top 92%', end: 'top 52%', scrub: 0.5 } })
      tl.to(l, { xPercent: -104, rotate: -8, ease: 'power2.in' }, 0).to(r, { xPercent: 104, rotate: 8, ease: 'power2.in' }, 0).set(el, { autoAlpha: 0 })
    }, el)
    return () => ctx.revert()
  }, [])
  return (
    <div ref={root} aria-hidden="true" className="gear-door">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="left-0" style={{ transformOrigin: '0% 50%' }}>
        <path d={DOOR_L} fill="var(--panel)" stroke="var(--accent)" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
        <circle cx="12" cy="50" r="3" fill="none" stroke="var(--line)" vectorEffect="non-scaling-stroke" />
      </svg>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="right-0" style={{ transformOrigin: '100% 50%' }}>
        <path d={DOOR_R} fill="var(--panel)" stroke="var(--accent)" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
        <circle cx="88" cy="50" r="3" fill="none" stroke="var(--line)" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.028 } } }
// parts drop onto the conveyor, bounce, and get carried into position
const letter = {
  hidden: (i) => ({ opacity: 0, x: -36, y: -80 - (i % 3) * 22, rotate: (i % 2 ? 1 : -1) * (25 + (i % 4) * 10) }),
  show: {
    opacity: 1,
    x: 0,
    y: [null, 6, -10, 0],
    rotate: 0,
    transition: { y: { duration: 0.55, times: [0, 0.55, 0.78, 1], ease: 'easeOut' }, default: { type: 'spring', stiffness: 380, damping: 20, mass: 0.7 } },
  },
}

/** Section title whose letters drop into place like parts onto a jig. */
export default function SectionHeading({ index, label, title, kicker }) {
  const id = `${label.toLowerCase()}-title`
  const words = title.split(' ')
  let n = 0
  return (
    <header className="relative mb-10 md:mb-14">
      <GearDoors />
      <m.p
        initial={{ opacity: 0, x: -20 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        className="label-mono flex items-center gap-3 text-cyan"
      >
        <span className="inline-block h-px w-8 bg-cyan" />
        SEC-{String(index).padStart(2, '0')} // {label}
      </m.p>
      <m.h2
        id={id}
        aria-label={title}
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-60px' }}
        className="mt-3 font-heading text-3xl font-bold tracking-tight text-fg sm:text-4xl md:text-5xl"
      >
        {words.map((w, wi) => (
          <span key={wi} aria-hidden="true" className="inline-block whitespace-nowrap">
            {[...w].map((ch) => {
              const i = n++
              return (
                <m.span key={i} custom={i} variants={letter} className="inline-block origin-bottom">
                  {ch}
                </m.span>
              )
            })}
            {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
          </span>
        ))}
      </m.h2>
      {/* conveyor the letters land on */}
      <div aria-hidden="true" className="relative mt-1 h-2 max-w-md overflow-hidden rounded-full border border-line bg-panel2">
        <div className="conveyor-belt absolute inset-y-0 -left-10 right-0" />
      </div>
      {kicker && (
        <m.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.4 }} className="mt-3 max-w-2xl text-muted">
          {kicker}
        </m.p>
      )}
    </header>
  )
}
