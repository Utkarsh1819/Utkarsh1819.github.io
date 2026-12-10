import { forwardRef } from 'react'
import { gearGeometry } from './gearGeometry'

/** Extruded spur gear with a hub boss. Rotates about its local z axis. */
const Gear = forwardRef(function Gear(
  { teeth, m = 0.1, depth = 0.25, material, hubMaterial, detail = 'high', hub = true, ...props },
  ref,
) {
  const r = (m * teeth) / 2
  const rf = r - 1.25 * m
  return (
    <group ref={ref} {...props}>
      <mesh geometry={gearGeometry(teeth, m, depth, { detail })} material={material} castShadow receiveShadow />
      {hub && (
        <mesh material={hubMaterial ?? material} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[rf * 0.42, rf * 0.42, depth * 1.5, detail === 'high' ? 24 : 12, 1, true]} />
        </mesh>
      )}
    </group>
  )
})

export default Gear
