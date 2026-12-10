import { lazy, useEffect, useRef, useState } from 'react'
import { m } from 'framer-motion'
import { education } from '../../data/portfolio'
import SceneCanvas from '../../three/SceneCanvas'
import MetalCard, { Depth } from '../ui/MetalCard'
import SectionHeading from '../ui/SectionHeading'
import Icon from '../ui/Icons'

const ShaftScene = lazy(() => import('../../three/scenes/ShaftScene'))

/** CSS fallback shaft when WebGL is unavailable. */
const flatShaft = (
  <div
    className="absolute top-0 bottom-0 left-1/2 w-3 -translate-x-1/2 rounded-full"
    style={{ background: 'linear-gradient(90deg, #3b424b, #eef1f4 35%, var(--steel) 55%, #2a2f35)' }}
  />
)

export default function Education() {
  const list = useRef(null)
  const itemRefs = useRef([])
  const [geom, setGeom] = useState({ height: 0, nodes: [] })
  const [revealed, setRevealed] = useState(() => education.map(() => false))

  useEffect(() => {
    const measure = () => {
      const top = list.current.getBoundingClientRect().top
      const nodes = itemRefs.current.map((el) => {
        const r = el.getBoundingClientRect()
        return r.top - top + r.height / 2
      })
      setGeom({ height: list.current.offsetHeight, nodes })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(list.current)
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          const i = itemRefs.current.indexOf(e.target)
          setRevealed((r) => (r[i] ? r : r.map((v, k) => (k === i ? true : v))))
        }),
      { threshold: 0.45 },
    )
    itemRefs.current.forEach((el) => io.observe(el))
    return () => {
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  return (
    <section id="education" aria-labelledby="education-title" className="relative scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading index={2} label="EDUCATION" title="Drive shaft of learning" kicker="A steel shaft turns as you scroll; a flat belt runs its length and each pulley spins up at a milestone." />
        <div className="relative">
          {/* the 3D shaft runs the full height of the timeline */}
          <div aria-hidden="true" className="absolute top-0 bottom-0 left-0 w-[64px] md:left-1/2 md:w-[120px] md:-translate-x-1/2">
            {geom.height > 0 && (
              <SceneCanvas
                scene={ShaftScene}
                sceneProps={{ height: geom.height, nodes: geom.nodes, revealed }}
                className="h-full w-full"
                orthographic
                camera={{ position: [0, 0, 300], near: 1, far: 1000 }}
                fallback={flatShaft}
                margin="60%"
              />
            )}
          </div>
          <ol ref={list} className="space-y-14 py-4">
            {education.map((e, i) => {
              const right = i % 2 === 1
              return (
                <li key={e.institution} ref={(el) => (itemRefs.current[i] = el)} className="relative grid items-center md:grid-cols-2">
                  <m.div
                    initial={{ opacity: 0, x: right ? 50 : -50 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: '-60px' }}
                    transition={{ duration: 0.6 }}
                    className={`pl-[76px] md:pl-0 ${right ? 'md:col-start-2 md:pl-20' : 'md:pr-20'}`}
                  >
                    <MetalCard className="p-6">
                      <Depth z={14} className="flex items-start justify-between gap-3">
                        <p className="label-mono text-cyan">{e.period}</p>
                        <span className={`label-mono rounded-sm border px-1.5 py-0.5 text-[0.58rem] ${e.status === 'IN PROGRESS' ? 'border-accent text-accent' : 'border-line text-muted'}`}>
                          {e.status}
                        </span>
                      </Depth>
                      <Depth z={34}>
                        <h3 className="mt-3 font-display text-xl font-bold text-fg">{e.institution}</h3>
                        <p className="mt-1 text-sm text-muted">{e.location}</p>
                      </Depth>
                      <Depth z={22} className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                        <p className="flex items-center gap-2 text-fg">
                          <Icon name="grad" className="h-4 w-4 text-accent" /> {e.qualification}
                        </p>
                        <p className="font-mono text-lg font-bold text-accent">{e.score}</p>
                      </Depth>
                    </MetalCard>
                  </m.div>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
