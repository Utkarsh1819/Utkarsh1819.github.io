import { lazy, Suspense, useEffect, useState } from 'react'
import { usePerf } from '../../lib/PerfContext'
import { onStageRequest, setStageStatus } from '../../lib/stageStore'
import ErrorBoundary from '../ui/ErrorBoundary'

const Stage = lazy(() => import('../../three/stage/Stage'))

const LOAD_DELAY = 3500 // ms after load, if the visitor hasn't interacted yet

/**
 * Loads the WebGL stage (three.js + R3F, the heaviest chunk) only AFTER first paint:
 * on the first interaction, when a 3D control asks for it, or (desktop only) ~3.5 s after load.
 * Phones load it on the first touch / scroll only — a visitor who never scrolls never pays for it.
 * Reduced motion / no WebGL → the stage never loads; sections keep their static images.
 */
export default function StageMount() {
  const perf = usePerf()
  const [go, setGo] = useState(false)
  const enabled = perf.webgl && !perf.reduced

  useEffect(() => {
    if (!enabled) {
      setStageStatus({ phase: 'off' })
      return
    }
    let done = false
    const start = () => {
      if (done) return
      done = true
      cleanup()
      setStageStatus({ phase: 'loading', tier: perf.tier })
      setGo(true)
    }
    // genuine input only — programmatic scrolls (restoration, layout settling) must not trigger it
    const evts = ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown']
    evts.forEach((e) => window.addEventListener(e, start, { passive: true, once: true }))
    const unReq = onStageRequest(start)
    let timer = 0
    const arm = () => (timer = setTimeout(start, LOAD_DELAY))
    if (!perf.mobile) {
      if (document.readyState === 'complete') arm()
      else window.addEventListener('load', arm, { once: true })
    }
    function cleanup() {
      evts.forEach((e) => window.removeEventListener(e, start))
      window.removeEventListener('load', arm)
      clearTimeout(timer)
      unReq()
    }
    return cleanup
  }, [enabled, perf.tier, perf.mobile])

  if (!go) return null
  return (
    <ErrorBoundary fallback={null} onError={() => setStageStatus({ phase: 'failed' })}>
      <Suspense fallback={null}>
        <Stage tier={perf.tier} />
      </Suspense>
    </ErrorBoundary>
  )
}
