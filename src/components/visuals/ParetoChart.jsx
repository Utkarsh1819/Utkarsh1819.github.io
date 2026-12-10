import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  LabelList,
  ZAxis,
} from 'recharts'

/**
 * ILLUSTRATIVE Pareto front — sample numbers shaped like the study's findings,
 * NOT the actual simulation results. Replace `designs` with your data if you like.
 */
const designs = [
  { name: 'Plate fin (baseline)', dp: 30.0, rth: 0.8 },
  { name: 'Tapered plate fin', dp: 21.9, rth: 0.832, tag: 'Tapered — best balance', side: 'right' },
  { name: 'Dimpled plate fin', dp: 38.5, rth: 0.704, tag: 'Dimpled — best cooling', side: 'left' },
  { name: 'Wavy plate fin', dp: 44.0, rth: 0.742 },
  { name: 'Perforated plate fin', dp: 25.5, rth: 0.851 },
  { name: 'Perforated (large holes)', dp: 24.2, rth: 0.874 },
  { name: 'Pin fin — square, inline', dp: 33.5, rth: 0.778 },
  { name: 'Pin fin — round, inline', dp: 28.0, rth: 0.815 },
  { name: 'Pin fin — round, staggered', dp: 41.0, rth: 0.735 },
  { name: 'Pin fin — elliptical', dp: 36.0, rth: 0.765 },
]

const front = designs
  .filter((d) => !designs.some((o) => o !== d && o.dp <= d.dp && o.rth <= d.rth && (o.dp < d.dp || o.rth < d.rth)))
  .sort((a, b) => a.dp - b.dp)

const others = designs.filter((d) => !front.includes(d))
const highlighted = designs.filter((d) => d.tag)

function PointLabel({ x, y, width = 0, height = 0, value, index }) {
  const side = highlighted[index]?.side ?? 'right'
  const cx = x + width / 2
  const cy = y + height / 2
  return (
    <text
      x={side === 'right' ? cx + 10 : cx - 10}
      y={cy + (side === 'right' ? -8 : 14)}
      textAnchor={side === 'right' ? 'start' : 'end'}
      fill="var(--accent)"
      fontSize={10.5}
    >
      {value}
    </text>
  )
}

function Tip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="rounded-sm border border-line bg-panel px-3 py-2 text-xs shadow-lg">
      <p className="font-display font-semibold text-fg">{d.name}</p>
      <p className="font-mono text-muted">ΔP = {d.dp.toFixed(1)} Pa</p>
      <p className="font-mono text-muted">R_th = {d.rth.toFixed(3)} K/W</p>
    </div>
  )
}

export default function ParetoChart({ height = 260 }) {
  return (
    <figure className="w-full">
      <div style={{ height }} className="w-full font-mono text-[11px]">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 16, right: 18, bottom: 28, left: 4 }}>
            <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" />
            <XAxis
              type="number"
              dataKey="dp"
              domain={[18, 48]}
              tick={{ fill: 'var(--muted)' }}
              stroke="var(--line)"
              label={{ value: 'Pressure drop ΔP (Pa)', position: 'insideBottom', offset: -16, fill: 'var(--muted)' }}
            />
            <YAxis
              type="number"
              dataKey="rth"
              domain={[0.68, 0.9]}
              tickFormatter={(v) => v.toFixed(2)}
              tick={{ fill: 'var(--muted)' }}
              stroke="var(--line)"
              width={58}
              label={{ value: 'R_th (K/W)', angle: -90, position: 'insideLeft', offset: 4, dy: 30, fill: 'var(--muted)' }}
            />
            <ZAxis range={[60, 60]} />
            <Tooltip content={<Tip />} cursor={{ stroke: 'var(--cyan)', strokeDasharray: '3 3' }} />
            <Scatter name="Designs" data={others} fill="var(--steel)" isAnimationActive={false} />
            <Scatter
              name="Pareto front"
              data={front}
              fill="var(--cyan)"
              line={{ stroke: 'var(--cyan)', strokeWidth: 1.5, strokeDasharray: '5 3' }}
              isAnimationActive={false}
            />
            <Scatter name="Highlighted" data={highlighted} fill="var(--accent)" shape="diamond" isAnimationActive={false}>
              <LabelList dataKey="tag" content={PointLabel} />
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="label-mono mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.6rem] text-muted">
        <span className="text-accent">◆ highlighted</span>
        <span className="text-cyan">● Pareto front</span>
        <span>● other designs</span>
        <span className="ml-auto rounded-sm border border-line px-1.5 py-0.5">Illustrative visual — sample data</span>
      </figcaption>
    </figure>
  )
}
