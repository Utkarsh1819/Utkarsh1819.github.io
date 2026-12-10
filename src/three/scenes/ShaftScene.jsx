import { usePerf } from '../../lib/PerfContext'
import DriveShaft from '../DriveShaft'
import StudioLights from '../StudioLights'
import { getMaterials } from '../materials'

export default function ShaftScene(props) {
  const perf = usePerf()
  return (
    <>
      <StudioLights />
      <DriveShaft {...props} materials={getMaterials()} detail={perf.tier === 'low' ? 'low' : 'high'} animate={!perf.reduced} />
    </>
  )
}
