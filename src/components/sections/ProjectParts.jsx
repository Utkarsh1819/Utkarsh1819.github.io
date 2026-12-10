import { lazy, Suspense } from 'react'
import { useInView } from '../../hooks/useInViewOnce'
import CampbellDiagram from '../visuals/CampbellDiagram'
import RotorModeShape from '../visuals/RotorModeShape'

const ParetoChart = lazy(() => import('../visuals/ParetoChart'))

export function MetricTiles({ metrics, compact = false }) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {metrics.map((m) => (
        <li key={m.value} className="rounded-sm border border-line bg-bg/50 p-3">
          <p className={`font-mono font-bold whitespace-nowrap text-accent text-glow ${compact ? 'text-lg' : 'text-xl sm:text-2xl'}`}>{m.value}</p>
          <p className="mt-1 text-xs leading-snug text-muted">{m.label}</p>
        </li>
      ))}
    </ul>
  )
}

function ChartSlot({ children, height }) {
  const [ref, inView] = useInView({ rootMargin: '200px' })
  return (
    <div ref={ref} style={{ minHeight: height }}>
      {inView && <Suspense fallback={<div className="label-mono grid h-full place-items-center text-muted">LOADING PLOT…</div>}>{children}</Suspense>}
    </div>
  )
}

/** The illustrative 2D chart(s) for a project. */
export function ProjectChart({ project, large = false, withModeShape = true }) {
  if (project.visual === 'pareto')
    return (
      <ChartSlot height={large ? 320 : 270}>
        <ParetoChart height={large ? 300 : 250} />
      </ChartSlot>
    )
  return (
    <div className="space-y-5">
      {withModeShape && <RotorModeShape />}
      <CampbellDiagram />
    </div>
  )
}
