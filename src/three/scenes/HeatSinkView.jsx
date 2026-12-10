import { usePerf } from '../../lib/PerfContext'
import HeatSinkScene from '../HeatSink3D'

export default function HeatSinkView({ type }) {
  const perf = usePerf()
  return (
    <>
      <ambientLight intensity={0.5} />
      <HeatSinkScene type={type} detail={perf.tier === 'low' ? 'low' : 'high'} animate={!perf.reduced} interactive={!perf.mobile} />
    </>
  )
}
