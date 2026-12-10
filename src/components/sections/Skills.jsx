import { lazy, useState } from 'react'
import { m } from 'framer-motion'
import { skills } from '../../data/portfolio'
import SceneCanvas from '../../three/SceneCanvas'
import GearTrainSvg from '../ui/Gear'
import Icon from '../ui/Icons'
import MetalCard, { Depth } from '../ui/MetalCard'
import { Dial } from '../ui/Readout'
import SectionHeading from '../ui/SectionHeading'

const GearboxScene = lazy(() => import('../../three/scenes/GearboxScene'))

export default function Skills() {
  const [active, setActive] = useState(-1)

  return (
    <section id="skills" aria-labelledby="skills-title" className="relative scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading index={3} label="SKILLS" title="Tool crib & capabilities" kicker="A sliding-mesh gearbox with one stage per discipline. Hover a panel or a gear to shift into that stage. Dials show self-assessed proficiency." />

        <div className="relative mb-10 h-[240px] overflow-hidden rounded-md border border-dashed border-line sm:h-[320px]">
          <SceneCanvas
            scene={GearboxScene}
            sceneProps={{ categories: skills, active, onActive: setActive }}
            className="absolute inset-0"
            camera={{ position: [0, 0.4, 7.2], fov: 34 }}
            label="3D sliding-mesh gearbox, one gear stage per skill category"
            fallback={<GearTrainSvg gears={[{ teeth: 20 }, { teeth: 12, angle: 20 }, { teeth: 16, angle: -20 }, { teeth: 10, angle: 20 }]} className="mx-auto h-full text-cyan" />}
          />
          <p className="label-mono pointer-events-none absolute bottom-2 left-3 text-[0.58rem] text-muted">FIG. 3.1 — 6-SPEED SLIDING-MESH GEARBOX · LAYSHAFT ↓ MAIN SHAFT ↑</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((cat, i) => {
            const avg = Math.round(cat.items.reduce((s, x) => s + x.level, 0) / cat.items.length)
            return (
              <m.div
                key={cat.category}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: (i % 3) * 0.08 }}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(-1)}
              >
                <MetalCard className={`h-full p-6 ${active === i ? '!border-accent/70' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <Depth z={30}>
                      <p className="label-mono text-[0.6rem] text-muted">GEAR {cat.code}-{String(i + 1).padStart(2, '0')}</p>
                      <h3 className="mt-1 flex items-center gap-2 font-display text-lg font-bold text-fg">
                        <Icon name={cat.icon} className="h-5 w-5 text-accent" />
                        {cat.category}
                      </h3>
                    </Depth>
                    <Depth z={44}>
                      <Dial value={avg} label={cat.category} size={84} />
                    </Depth>
                  </div>
                  <Depth z={18} as="ul" className="mt-4 space-y-2.5">
                    {cat.items.map((s, k) => (
                      <m.li
                        key={s.name}
                        className="group"
                        initial={{ x: -60, opacity: 0 }}
                        whileInView={{ x: 0, opacity: 1 }}
                        viewport={{ once: true, margin: '-30px' }}
                        transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.15 + k * 0.09 }}
                      >
                        <div
                          className={`flex items-center justify-between gap-2 rounded-sm border px-2.5 py-1.5 transition-[border-color,box-shadow] duration-300 group-hover:border-cyan ${active === i ? 'border-accent/80 bg-accent/10 shadow-[0_0_12px_-4px_var(--accent)]' : 'border-line bg-bg/40'}`}
                        >
                          <span className="flex items-center gap-2 text-sm text-fg">
                            <Icon name={cat.icon} className="h-3.5 w-3.5 text-cyan" />
                            {s.name}
                          </span>
                          <span className="flex items-center gap-2">
                            <span className="relative h-1.5 w-16 overflow-hidden rounded-full bg-line" aria-hidden="true">
                              <m.span
                                className="absolute inset-0 origin-left rounded-full bg-accent"
                                initial={{ scaleX: 0 }}
                                whileInView={{ scaleX: s.level / 100 }}
                                viewport={{ once: true }}
                                transition={{ duration: 1, delay: 0.2 }}
                              />
                            </span>
                            <span className="w-7 text-right font-mono text-[0.68rem] text-muted">
                              {s.level}
                              <span className="sr-only"> percent</span>
                            </span>
                          </span>
                        </div>
                      </m.li>
                    ))}
                  </Depth>
                </MetalCard>
              </m.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
