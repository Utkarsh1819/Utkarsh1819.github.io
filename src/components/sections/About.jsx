import { lazy, useEffect, useRef } from 'react'
import { gsap } from '../../lib/smoothScroll'
import { m } from 'framer-motion'
import { about } from '../../data/portfolio'
import SceneCanvas from '../../three/SceneCanvas'
import MetalCard, { Depth } from '../ui/MetalCard'
import { Readout } from '../ui/Readout'
import SectionHeading from '../ui/SectionHeading'

const BearingScene = lazy(() => import('../../three/scenes/BearingScene'))

export default function About() {
  // bearing assembles as the figure scrolls through the viewport
  const fig = useRef(null)
  const progress = useRef(0)
  useEffect(() => {
    const st = gsap.context(() => {
      gsap.to(progress, {
        current: 1,
        ease: 'none',
        scrollTrigger: { trigger: fig.current, start: 'top 90%', end: 'center 45%', scrub: true },
      })
    })
    return () => st.revert()
  }, [])

  return (
    <section id="about" aria-labelledby="about-title" className="relative scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading index={1} label="ABOUT" title="Engineer in the making" />
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          <m.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.6 }}>
            <MetalCard className="p-6 sm:p-8" maxTilt={4}>
              <Depth z={10}>
                <p className="label-mono mb-4 text-muted">NOTES // GENERAL</p>
              </Depth>
              <Depth z={24} className="space-y-4 text-[1.05rem] leading-relaxed text-fg/90">
                {about.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </Depth>
              <Depth z={36}>
                <p className="label-mono mt-6 mb-3 text-muted">CORE SUBJECTS</p>
                <ul className="flex flex-wrap gap-2">
                  {about.focus.map((f) => (
                    <li key={f} className="rounded-sm border border-line bg-bg/40 px-2.5 py-1 font-mono text-xs text-fg">
                      {f}
                    </li>
                  ))}
                </ul>
              </Depth>
            </MetalCard>
          </m.div>

          <m.figure
            ref={fig}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="relative min-h-[320px] overflow-hidden rounded-md border border-dashed border-line"
          >
            <SceneCanvas
              scene={BearingScene}
              sceneProps={{ progressRef: progress }}
              className="absolute inset-0"
              camera={{ position: [0, 0, 7.4], fov: 35 }}
              label="Exploded 3D deep-groove ball bearing that assembles as you scroll"
              fallback={<div className="grid h-full place-items-center label-mono text-muted">6205 DEEP-GROOVE BALL BEARING</div>}
            />
            <figcaption className="label-mono pointer-events-none absolute bottom-3 left-3 text-[0.58rem] text-cyan">
              FIG. 1.1 — 6205 DEEP-GROOVE BALL BEARING · EXPLODED → ASSEMBLED
            </figcaption>
          </m.figure>
        </div>

        <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Key figures">
          {about.stats.map((s, i) => (
            <m.li key={s.label} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5, delay: i * 0.08 }}>
              <Readout {...s} index={i} />
            </m.li>
          ))}
        </ul>
      </div>
    </section>
  )
}
