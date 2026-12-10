import { lazy, startTransition, Suspense, useEffect, useState } from 'react'
import { startMachineBus } from './lib/machineBus'
import StageMount from './components/stage/StageMount'
import { LazyMotion, MotionConfig } from 'framer-motion'

const motionFeatures = () => import('./lib/motionFeatures').then((r) => r.default)
import { useTheme } from './hooks/useTheme'
import { PerfProvider, usePerf } from './lib/PerfContext'
import { HireMeProvider } from './lib/HireMeContext'
import { bindAnchorLinks, initSmoothScroll, ScrollTrigger } from './lib/smoothScroll'
import BlueprintGrid from './components/ui/BlueprintGrid'
import Cursor from './components/ui/Cursor'
import GaugeScrollProgress from './components/ui/GaugeScrollProgress'
import Loader from './components/ui/Loader'
import SectionTransition from './components/ui/SectionTransition'
import WhatsAppButton from './components/ui/WhatsAppButton'
import Navbar from './components/sections/Navbar'
import Hero from './components/sections/Hero'

// below-the-fold sections: split out of the entry chunk, prefetched as soon as the page is idle
const load = {
  About: () => import('./components/sections/About'),
  Education: () => import('./components/sections/Education'),
  Skills: () => import('./components/sections/Skills'),
  Experience: () => import('./components/sections/Experience'),
  Projects: () => import('./components/sections/Projects'),
  Contact: () => import('./components/sections/Contact'),
  Footer: () => import('./components/sections/Footer'),
  HireMeModal: () => import('./components/sections/HireMeModal'),
}
const About = lazy(load.About)
const Education = lazy(load.Education)
const Skills = lazy(load.Skills)
const Experience = lazy(load.Experience)
const Projects = lazy(load.Projects)
const Contact = lazy(load.Contact)
const Footer = lazy(load.Footer)
const HireMeModal = lazy(load.HireMeModal)

/** Reserves space (no layout shift) and keeps the anchor target until the section arrives. */
const Hold = ({ id, h }) => <section id={id} aria-busy="true" style={{ minHeight: h }} />

startMachineBus()

function Site() {
  const perf = usePerf()
  const { theme, toggle } = useTheme()
  const ready = true
  // Below-the-fold sections. Desktop: mounted right away. Phones: mounted on the first touch / key /
  // wheel, or when the visitor scrolls toward them — and as a transition, so React time-slices it.
  const [rest, setRest] = useState(() => !perf.mobile || !!location.hash)
  useEffect(() => {
    if (rest) return
    const go = () => startTransition(() => setRest(true))
    const evts = ['touchstart', 'pointerdown', 'wheel', 'keydown']
    evts.forEach((e) => window.addEventListener(e, go, { passive: true, once: true }))
    const sentinel = document.getElementById('below-fold')
    const io = new IntersectionObserver(([e]) => e.isIntersecting && go(), { rootMargin: '50% 0px' }) // hero is ~190vh tall on phones → fires ~40vh into the scroll
    if (sentinel) io.observe(sentinel)
    return () => {
      evts.forEach((e) => window.removeEventListener(e, go))
      io.disconnect()
    }
  }, [rest])

  useEffect(() => initSmoothScroll({ reduced: perf.reduced }), [perf.reduced])
  useEffect(() => {
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 200))
    const id = idle(() => Object.values(load).forEach((f) => f()))
    // lazy sections change the page height → re-measure scroll triggers (debounced)
    let t = 0
    const ro = new ResizeObserver(() => {
      clearTimeout(t)
      t = setTimeout(() => ScrollTrigger.refresh(), 150)
    })
    ro.observe(document.getElementById('main'))
    return () => {
      ;(window.cancelIdleCallback || clearTimeout)(id)
      clearTimeout(t)
      ro.disconnect()
    }
  }, [])
  useEffect(() => bindAnchorLinks(), [])
  useEffect(() => {
    if (!ready) return
    // layout settles after fonts + loader → recompute trigger positions
    const id = setTimeout(() => ScrollTrigger.refresh(), 300)
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
    return () => clearTimeout(id)
  }, [ready])


  return (
    <>
      <Loader />
      <BlueprintGrid />
      <StageMount />
      <Cursor />
      <GaugeScrollProgress />
      <Navbar theme={theme} onToggleTheme={toggle} />
      <main id="main" className="overflow-x-clip">
        <Hero />
        <div id="below-fold" aria-hidden="true" />
        {rest ? (
          <>
            <SectionTransition code="PL-01" note="SURFACE GROUND · Ra 0.8 µm" />
            <Suspense fallback={<Hold id="about" h="900px" />}>
              <About />
            </Suspense>
            <SectionTransition code="PL-02" note="TOL. ±0.05 UNLESS STATED" />
            <Suspense fallback={<Hold id="education" h="1000px" />}>
              <Education />
            </Suspense>
            <SectionTransition code="PL-03" note="HEAT TREAT: NORMALISED" />
            <Suspense fallback={<Hold id="skills" h="1400px" />}>
              <Skills />
            </Suspense>
            <SectionTransition code="PL-04" note="INSPECTED · CLASS A" />
            <Suspense fallback={<Hold id="experience" h="1100px" />}>
              <Experience />
            </Suspense>
            <SectionTransition code="PL-05" note="THIRD-ANGLE PROJECTION" />
            <Suspense fallback={<Hold id="projects" h="1800px" />}>
              <Projects />
            </Suspense>
            <SectionTransition code="PL-06" note="BREAK ALL SHARP EDGES" />
            <Suspense fallback={<Hold id="contact" h="800px" />}>
              <Contact />
            </Suspense>
          </>
        ) : (
          <>
            <Hold id="about" h="900px" />
            <Hold id="education" h="1000px" />
            <Hold id="skills" h="1400px" />
            <Hold id="experience" h="1100px" />
            <Hold id="projects" h="1800px" />
            <Hold id="contact" h="800px" />
          </>
        )}
      </main>
      {rest && (
        <Suspense fallback={null}>
          <Footer />
        </Suspense>
      )}
      <WhatsAppButton />
      <Suspense fallback={null}>
        <HireMeModal />
      </Suspense>
    </>
  )
}

export default function App() {
  return (
    <LazyMotion features={motionFeatures} strict>
      <MotionConfig reducedMotion="user">
        <PerfProvider>
          <HireMeProvider>
            <Site />
          </HireMeProvider>
        </PerfProvider>
      </MotionConfig>
    </LazyMotion>
  )
}
