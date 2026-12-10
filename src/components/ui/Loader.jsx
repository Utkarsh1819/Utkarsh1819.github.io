import { useEffect, useState } from 'react'
import { GearShape } from './Gear'

const STEPS = Array.from({ length: 11 }, (_, i) => String(i * 10).padStart(3, '0'))

/**
 * First-visit boot sequence (≤ 1.2 s, never blocks on loading): gears spin up, an odometer runs
 * 000→100 %, the blast doors open. Every animation is CSS transform / opacity only (compositor
 * thread — no main-thread cost), see `#boot` in index.css. Skipped on later visits in the session
 * and with reduced motion (index.html marks <html class="booted">).
 */
export default function Loader() {
  const [show, setShow] = useState(() => !document.documentElement.classList.contains('booted'))
  useEffect(() => {
    if (!show) return
    const id = setTimeout(() => setShow(false), 1250)
    return () => clearTimeout(id)
  }, [show])
  if (!show) return null
  return (
    <div id="boot" role="status" aria-label="Loading">
      <div className="boot-door boot-l" />
      <div className="boot-door boot-r" />
      <div className="boot-core" aria-hidden="true">
        <div className="boot-gears">
          <div className="boot-g1 text-cyan">
            <svg viewBox="-40 -40 80 80" width="72" height="72">
              <GearShape teeth={18} module={4} />
            </svg>
          </div>
          <div className="boot-g2 text-accent">
            <svg viewBox="-26 -26 52 52" width="46" height="46">
              <GearShape teeth={10} module={4} variant="outline" />
            </svg>
          </div>
        </div>
        <p className="boot-pct">
          <span className="boot-odo">
            <span className="boot-strip">
              {STEPS.map((v) => (
                <span key={v}>{v}</span>
              ))}
            </span>
          </span>
          %
        </p>
        <div className="boot-bar">
          <i />
        </div>
        <p className="boot-note">SYSTEM SPIN-UP // DWG NO. UTK-24BME</p>
      </div>
    </div>
  )
}
