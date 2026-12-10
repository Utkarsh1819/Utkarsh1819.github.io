import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger } from '../../lib/smoothScroll'
import GearTrain from './Gear'

/**
 * Between-section transition: a machined steel plate wipes open across the page
 * while a conveyor belt runs between two meshing gears (both driven by scroll).
 */
export default function SectionTransition({ code = 'PL-00', note = 'MACHINED FINISH Ra 0.8' }) {
  const root = useRef(null)
  const belt = useRef(null)

  useEffect(() => {
    const el = root.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelector('[data-plate]'),
        { clipPath: 'inset(0 100% 0 0)' },
        { clipPath: 'inset(0 0% 0 0)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 55%', scrub: 0.6 } },
      )
      ScrollTrigger.create({
        trigger: el,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate: (self) => {
          if (belt.current) belt.current.style.backgroundPositionX = `${self.progress * 600}px`
        },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={root} aria-hidden="true" className="mx-auto my-6 w-full max-w-6xl px-4 sm:px-6">
      <div className="relative flex items-center gap-2">
        <GearTrain gears={[{ teeth: 14 }, { teeth: 9, angle: 90 }]} className="w-14 shrink-0 text-cyan opacity-80" />
        <div data-plate className="brushed relative flex h-12 min-w-0 flex-1 items-center justify-between gap-3 rounded-sm border border-line px-3 shadow-[var(--shadow)]">
          <span className="rivet shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
            <div className="flex items-center justify-between">
              <span className="label-mono text-[0.6rem] text-accent">{code}</span>
              <span className="label-mono hidden text-[0.6rem] text-muted sm:inline">{note}</span>
            </div>
            {/* conveyor belt with rollers */}
            <div className="relative h-3">
              <div
                ref={belt}
                className="absolute inset-0 rounded-full border border-black/40"
                style={{
                  background: 'repeating-linear-gradient(90deg, #22262c 0 14px, #3a4049 14px 16px, #22262c 16px 20px)',
                  boxShadow: 'inset 0 2px 3px rgba(0,0,0,.6)',
                }}
              />
              <div className="absolute inset-y-0 left-1 flex w-[calc(100%-8px)] items-center justify-between">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className="h-2 w-2 rounded-full bg-steel/60 shadow-[inset_0_-1px_1px_rgba(0,0,0,.5)]" />
                ))}
              </div>
            </div>
          </div>
          <span className="rivet shrink-0" />
        </div>
        <GearTrain gears={[{ teeth: 9 }, { teeth: 14, angle: 90 }]} className="w-14 shrink-0 text-cyan opacity-80" speed={1.4} />
      </div>
    </div>
  )
}
