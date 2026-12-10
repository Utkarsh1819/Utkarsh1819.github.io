import { usePerf } from '../../lib/PerfContext'
import RotorScene from '../Rotor3D'
import StudioLights from '../StudioLights'
import { useMaterials } from '../materials'

export default function RotorView({ rpmRef }) {
  const perf = usePerf()
  const materials = useMaterials()
  return (
    <>
      <StudioLights />
      <RotorScene rpmRef={rpmRef} materials={materials} detail={perf.tier === 'low' ? 'low' : 'high'} animate={!perf.reduced} interactive={!perf.mobile} />
    </>
  )
}
