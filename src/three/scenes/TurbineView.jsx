import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { bus } from '../../lib/machineBus'
import { usePerf } from '../../lib/PerfContext'
import { TurbineAssembly } from '../stations/Stations'
import StudioLights from '../StudioLights'

/** Experience slot: cut-away spiral casing, wicket gates, runner, generator and water flow. */
export default function TurbineView({ openRef, generatorRef }) {
  const perf = usePerf()
  const speed = useRef(0)
  const gate = useRef(0)
  const rig = useRef()
  useFrame((_, dt) => {
    const o = openRef?.current ?? 1 // wicket gates open as the section scrolls in → runner spins up
    gate.current += (o - gate.current) * 0.05
    speed.current = gate.current * 1.2 * (0.8 + bus.boost * 0.25)
    rig.current.rotation.y += Math.min(dt, 0.05) * 0.05
  })
  return (
    <>
      <StudioLights />
      <group ref={rig} scale={0.62} position={[0, -0.35, 0]} rotation={[0.1, 0, 0]}>
        <TurbineAssembly hi={perf.tier !== 'low'} particles={perf.tier === 'low' ? 260 : 700} speedRef={speed} gateRef={gate} generatorRef={generatorRef} />
      </group>
    </>
  )
}
