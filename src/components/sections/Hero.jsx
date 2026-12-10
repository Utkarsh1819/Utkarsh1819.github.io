import { lazy, useEffect, useRef, useState } from 'react'
import { profile, site } from '../../data/portfolio'
import { usePerf } from '../../lib/PerfContext'
import { useHireMe } from '../../lib/HireMeContext'
import { bus, on, setEngine } from '../../lib/machineBus'
import { requestStage, useStageStatus } from '../../lib/stageStore'
import { gsap, ScrollTrigger } from '../../lib/smoothScroll'
import SceneCanvas from '../../three/SceneCanvas'
import Icon from '../ui/Icons'
import SparkButton from '../ui/SparkButton'
import Typewriter from '../ui/Typewriter'

const HeroNameScene = lazy(() => import('../../three/scenes/HeroNameScene'))

/** Engine-room RPM readout, updated from the shared ticker (no React renders). */
function RpmReadout() {
  const el = useRef(null)
  const bar = useRef(null)
  useEffect(() => {
    let shown = -1
    const tick = () => {
      const rpm = Math.round(180 + bus.engine.level * 2900 + bus.boost * 260)
      if (rpm === shown || !el.current) return
      shown = rpm
      el.current.textContent = String(rpm).padStart(4, '0')
      bar.current.style.transform = `scaleX(${Math.min(rpm / 3600, 1).toFixed(3)})`
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])
  return (
    <div className="flex items-center gap-3 rounded-sm border border-black/40 bg-[#07090b] px-3 py-2 shadow-[inset_0_2px_8px_rgba(0,0,0,0.8)]">
      <span className="label-mono text-[0.55rem] text-muted">CRANK</span>
      <span ref={el} className="w-[4ch] font-mono text-lg font-bold text-accent text-glow tabular-nums">
        0180
      </span>
      <span className="label-mono text-[0.55rem] text-muted">RPM</span>
      <span className="relative h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
        <span ref={bar} className="absolute inset-0 origin-left bg-accent" style={{ transform: 'scaleX(0.05)' }} />
      </span>
    </div>
  )
}

export default function Hero() {
  const perf = usePerf()
  const stage = useStageStatus()
  const { openHireMe } = useHireMe()
  const section = useRef(null)
  const overlay = useRef(null)
  const caption = useRef(null)
  const facts = useRef(null)
  const [engine, setEngineState] = useState(false)
  const [name3D, setName3D] = useState(false)
  const scrolly = !perf.reduced
  const live = stage.phase === 'ready'

  useEffect(() => on('hero-name', setName3D), [])

  // the static poster (index.html #hero-poster) shows until the live stage has drawn,
  // and only while the hero is on screen
  useEffect(() => {
    const poster = document.getElementById('hero-poster')
    if (!poster) return
    let inHero = true
    const sync = () => poster.classList.toggle('poster-off', live || !inHero)
    const io = new IntersectionObserver(([e]) => ((inHero = e.isIntersecting), sync()))
    io.observe(section.current)
    sync()
    return () => io.disconnect()
  }, [live])

  // scroll-driven: progress → explode / dolly the room camera, fade the copy out
  useEffect(() => {
    if (!scrolly) return
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => (bus.heroProgress = self.progress),
      })
      gsap.to(overlay.current, {
        opacity: 0,
        y: -60,
        ease: 'none',
        scrollTrigger: {
          trigger: section.current,
          start: 'top top',
          end: '18% top',
          scrub: true,
          onUpdate: (self) => (bus.heroCopy = 1 - self.progress),
        },
      })
      gsap.fromTo(
        caption.current,
        { opacity: 0, y: 30 },
        {
          keyframes: [{ opacity: 1, y: 0, duration: 1 }, { opacity: 1, duration: 2 }, { opacity: 0, y: -20, duration: 1 }],
          ease: 'none',
          scrollTrigger: { trigger: section.current, start: '15% top', end: '80% top', scrub: true },
        },
      )
    }, section)
    return () => ctx.revert()
  }, [scrolly])

  const toggleEngine = () => {
    const next = !engine
    setEngineState(next)
    setEngine(next)
    requestStage()
    if (next && facts.current && !perf.reduced) {
      facts.current.classList.remove('flicker-on')
      void facts.current.offsetWidth // restart the animation
      facts.current.classList.add('flicker-on')
    }
  }

  // per-character spans: the 3D name lays its letters over these exact positions
  let n = 0
  const chars = (word, accent) =>
    [...word].map((ch) => (
      <span key={n} data-ch="" data-accent={accent ? '1' : '0'} data-n={n++} className="inline-block">
        {ch}
      </span>
    ))

  return (
    <section id="hero" ref={section} aria-label="Introduction" className={`relative ${scrolly ? (perf.mobile ? 'h-[190vh]' : 'h-[260vh]') : 'h-[100svh]'}`}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* readability scrim for the poster only — the live room draws its own scrim in 3D */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,var(--bg)_0%,color-mix(in_srgb,var(--bg)_75%,transparent)_35%,transparent_65%)] transition-opacity duration-700 max-lg:bg-[linear-gradient(180deg,color-mix(in_srgb,var(--bg)_85%,transparent)_0%,color-mix(in_srgb,var(--bg)_40%,transparent)_60%,transparent_100%)] ${live ? 'opacity-0' : 'opacity-100'}`}
        />

        <div ref={overlay} className="pointer-events-none relative mx-auto flex h-full w-full max-w-6xl items-center px-4 pt-16 sm:px-6">
          <div className="pointer-events-auto max-w-xl">
            <p className="label-mono flex items-center gap-3 text-cyan">
              <span className="inline-block h-px w-8 bg-cyan" />
              SEC-00 // GENERAL ARRANGEMENT · {site.drawingNo}
            </p>
            <SceneCanvas scene={HeroNameScene} orthographic camera={{ position: [0, 0, 600], near: 1, far: 2000 }} margin="0%" className="mt-5">
              <h1
                aria-label={`${profile.firstName} ${profile.lastName}`}
                data-3d={name3D ? '1' : '0'}
                className="hero-name font-heading text-[2.6rem] leading-[1] font-bold tracking-tight text-fg sm:text-6xl lg:text-7xl"
              >
                <span aria-hidden="true">{chars(profile.firstName, false)}</span>
                <br />
                <span aria-hidden="true" className="text-accent text-glow">
                  {chars(profile.lastName, true)}
                </span>
              </h1>
            </SceneCanvas>
            <p className="mt-5 min-h-[2.2em] font-display text-xl font-semibold text-fg sm:text-2xl">
              <span className="text-muted">&gt; </span>
              <Typewriter words={profile.roles} />
            </p>
            <p className="mt-3 max-w-lg text-base text-muted sm:text-lg">{profile.tagline}</p>
            <div className="mt-8 flex flex-wrap gap-3 sm:gap-4">
              <SparkButton variant="hire" onClick={openHireMe} aria-haspopup="dialog">
                Hire Me <Icon name="arrow" />
              </SparkButton>
              <SparkButton href="#projects" variant="secondary">
                View Projects
              </SparkButton>
              <SparkButton href={profile.resumeUrl} variant="ghost" download>
                <Icon name="download" /> Resume
              </SparkButton>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {!perf.reduced && perf.webgl && (
                <button
                  type="button"
                  onClick={toggleEngine}
                  aria-pressed={engine}
                  className={`switch label-mono flex items-center gap-2 rounded-sm border px-3 py-2 text-[0.66rem] ${engine ? 'border-accent bg-accent/15 text-accent' : 'border-line bg-panel/70 text-fg'}`}
                >
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${engine ? 'bg-[#38e07b] shadow-[0_0_8px_#38e07b]' : 'bg-[#5a1a1a]'}`} />
                  {engine ? 'Stop Engine' : 'Start Engine'}
                </button>
              )}
              {!perf.reduced && perf.webgl && <RpmReadout />}
            </div>
            <ul
              ref={facts}
              className="label-mono mt-4 inline-flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm border border-line bg-panel/70 px-4 py-2.5 text-[0.66rem] text-fg backdrop-blur-sm"
              aria-label="Quick facts"
            >
              <li className="flex items-center gap-1.5">
                <span aria-hidden="true">📍</span> {profile.location}
              </li>
              <li aria-hidden="true" className="text-line">
                |
              </li>
              <li>{profile.degree}</li>
              <li aria-hidden="true" className="text-line">
                |
              </li>
              <li>
                CGPA <span className="text-accent">{profile.cgpa}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* exploded-view caption, visible mid-scroll */}
        {scrolly && (
          <div ref={caption} className="pointer-events-none absolute bottom-24 left-4 opacity-0 sm:right-8 sm:bottom-10 sm:left-auto">
            <div className="rounded-sm border border-cyan/50 bg-bg/80 px-4 py-3 backdrop-blur-sm">
              <p className="label-mono text-[0.6rem] text-cyan">VIEW B — EXPLODED ASSEMBLY · ASSY UTK-01</p>
              <p className="mt-1 font-display text-sm text-fg">Inline-4 crank · belt drive · gear train · turbine rotor</p>
              <p className="label-mono mt-1 text-[0.55rem] text-muted">KEEP SCROLLING TO REASSEMBLE ↓</p>
            </div>
          </div>
        )}

        {!perf.mobile && !perf.reduced && (
          <p className="label-mono pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-[0.6rem] text-muted md:block">
            DRAG TO ORBIT · SCROLL TO EXPLODE
          </p>
        )}
      </div>
    </section>
  )
}
