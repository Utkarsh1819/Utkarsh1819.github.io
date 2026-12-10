import { useEffect, useRef, useState } from 'react'
import { advance, Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { gsap } from 'gsap'
import { bus } from '../../lib/machineBus'
import { setStageStatus } from '../../lib/stageStore'
import MachineRoom from './MachineRoom'
import Renderer from './Renderer'
import Slots from './Slots'
import { lowerTier, QUALITY, QualityContext, stepDown } from './quality'

// R3F 9.8 still constructs THREE.Clock internally (three r18x deprecates it). Drop only that one
// known third-party deprecation notice so the console stays clean; everything else passes through.
if (!console.warn.__stageFiltered) {
  const warn = console.warn.bind(console)
  const filtered = (...a) => {
    if (typeof a[0] === 'string' && a[0].startsWith('THREE.Clock: This module has been deprecated')) return
    warn(...a)
  }
  filtered.__stageFiltered = true
  console.warn = filtered
}

/**
 * One render loop for the whole site: GSAP's ticker (which also drives Lenis + ScrollTrigger)
 * advances R3F. Renders are skipped while the tab is hidden and halved after 10 s of no input.
 * Resolution is never changed on scroll: resizing the WebGL buffer clears it for a frame and
 * makes the 3D name (and everything else) visibly blink.
 */
function Driver() {
  useEffect(() => {
    let n = 0
    const tick = () => {
      if (document.hidden) return
      n++
      if (bus.idle > 10 && n % 2) return // idle → 30 fps, still alive
      // R3F stores this value as clock.elapsedTime, which every scene reads in SECONDS. Passing
      // milliseconds made time run 1000× fast: lights and shaders jumped every frame (the hero name
      // flashed bright/dim) and frame deltas were ~16 instead of ~0.016.
      advance(performance.now() / 1000)
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])
  return null
}

/** The single, fixed, full-screen WebGL canvas behind the page. */
export default function Stage({ tier: heuristicTier }) {
  // null until detect-gpu answers (≤ 1.2 s): the canvas starts at its final resolution instead of
  // resizing a moment after it appears, which would blink the whole scene
  const [tier, setTier] = useState(null)
  const q = QUALITY[tier ?? heuristicTier]

  // refine with detect-gpu (benchmarks are self-hosted in /public/benchmarks) — only ever downgrades
  useEffect(() => {
    let alive = true
    const settle = (t) => alive && setTier((cur) => cur ?? t)
    const timer = setTimeout(() => settle(heuristicTier), 1200)
    import('detect-gpu')
      .then(({ getGPUTier }) => getGPUTier({ benchmarksURL: '/benchmarks' }))
      .then((r) => {
        if (!r) return settle(heuristicTier)
        const t = r.tier >= 3 ? 'high' : r.tier === 2 ? 'medium' : 'low'
        const next = lowerTier(heuristicTier, r.isMobile ? 'low' : t)
        if (alive) setTier((cur) => (cur ? lowerTier(cur, next) : next))
      })
      .catch(() => settle(heuristicTier))
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [heuristicTier])
  useEffect(() => {
    if (tier) setStageStatus({ tier })
  }, [tier])
  // resolution is fixed by the first settled tier; later steps down (PerformanceMonitor) only cut
  // effects and particles, because resizing the canvas blanks it for a frame
  const dpr = useRef(null)
  if (tier && !dpr.current) dpr.current = q.dpr
  if (!tier) return null

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-20">
      <Canvas
        frameloop="never"
        dpr={dpr.current}
        flat={false}
        gl={{ antialias: !q.postfx, alpha: false, stencil: false, powerPreference: 'high-performance' }}
        camera={{ fov: 38, position: [-1, 1.2, 10], near: 0.1, far: 140 }}
        eventSource={document.getElementById('root')}
        eventPrefix="client"
        onCreated={({ gl }) => gl.setClearColor('#0d0f12')}
      >
        <Driver />
        <PerformanceMonitor flipflops={3} onDecline={() => setTier((t) => stepDown(t))} />
        <QualityContext.Provider value={q}>
          <MachineRoom />
          <Slots />
          <Renderer postfx={q.postfx} />
        </QualityContext.Provider>
      </Canvas>
    </div>
  )
}
