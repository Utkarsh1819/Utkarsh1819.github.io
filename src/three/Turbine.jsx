import { forwardRef, useMemo } from 'react'

/** Axial turbine rotor: hub, twisted blades, nose cone and shroud. Spins about local z. */
const Turbine = forwardRef(function Turbine({ materials, blades = 15, detail = 'high', ...props }, ref) {
  const angles = useMemo(() => Array.from({ length: blades }, (_, i) => (i / blades) * Math.PI * 2), [blades])
  const seg = detail === 'high' ? 32 : 12
  return (
    <group ref={ref} {...props}>
      <mesh material={materials.steel} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.36, 0.45, seg]} />
      </mesh>
      <mesh material={materials.hot} position={[0, 0, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.26, 0.34, seg]} />
      </mesh>
      {angles.map((a) => (
        <group key={a} rotation={[0, 0, a]}>
          <mesh material={materials.steel} position={[0.7, 0, 0.02]} rotation={[0.6, 0, 0]} castShadow>
            <boxGeometry args={[0.82, 0.24, 0.025]} />
          </mesh>
        </group>
      ))}
      <mesh material={materials.dark}>
        <torusGeometry args={[1.14, 0.05, 8, seg * 2]} />
      </mesh>
    </group>
  )
})

export default Turbine
