import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const R = 0.32 // crank radius
const L = 1.05 // connecting-rod length
const lerp = THREE.MathUtils.lerp

/**
 * Crank–slider mechanism: crankshaft → connecting rod → piston in a cylinder.
 * Exact kinematics: y_piston = r·cosθ + √(L² − r²·sin²θ).
 * `angleRef` supplies the crank angle (radians); `explodeRef` (0–1) separates the parts.
 */
export default function Piston({ materials, angleRef, explodeRef, detail = 'high', ...props }) {
  const crank = useRef()
  const pin = useRef()
  const rod = useRef()
  const piston = useRef()
  const sleeve = useRef()
  const seg = detail === 'high' ? 32 : 14

  useFrame(() => {
    const th = angleRef.current
    const e = explodeRef?.current ?? 0
    const px = R * Math.sin(th)
    const py = R * Math.cos(th)
    const yp = py + Math.sqrt(L * L - px * px)
    const phi = Math.atan2(px, yp - py)

    crank.current.rotation.z = -th
    crank.current.position.z = lerp(0, -0.7, e)
    pin.current.position.set(px, py, lerp(0.12, 0.5, e))
    rod.current.position.set(px / 2 + lerp(0, 0.9, e), (py + yp) / 2, lerp(0.12, 0.5, e))
    rod.current.rotation.z = phi
    piston.current.position.set(0, yp + 0.16 + lerp(0, 0.9, e), lerp(0.12, 0.12, e))
    sleeve.current.position.y = lerp(1.32, 2.6, e)
  })

  return (
    <group {...props}>
      {/* crank web + main journal */}
      <group ref={crank}>
        <mesh material={materials.dark} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 0.14, seg]} />
        </mesh>
        <mesh material={materials.steel} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.3]}>
          <cylinderGeometry args={[0.1, 0.1, 0.6, seg / 2]} />
        </mesh>
        {/* counterweight */}
        <mesh material={materials.brushed} position={[0, -0.28, 0.02]}>
          <boxGeometry args={[0.62, 0.3, 0.16]} />
        </mesh>
      </group>
      {/* crank pin */}
      <mesh ref={pin} material={materials.brass} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.3, seg / 2]} />
      </mesh>
      {/* connecting rod */}
      <group ref={rod}>
        <mesh material={materials.steel}>
          <boxGeometry args={[0.1, L, 0.08]} />
        </mesh>
        <mesh material={materials.steel} position={[0, -L / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.1, 0.035, 8, seg]} />
        </mesh>
        <mesh material={materials.steel} position={[0, L / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.07, 0.03, 8, seg]} />
        </mesh>
      </group>
      {/* piston with glowing hot crown ring */}
      <group ref={piston}>
        <mesh material={materials.steel} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.38, seg]} />
        </mesh>
        <mesh material={materials.hot} position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.28, 0.3, 0.03, seg]} />
        </mesh>
        {[0.08, 0.0, -0.08].map((y) => (
          <mesh key={y} material={materials.black} position={[0, y + 0.05, 0]}>
            <torusGeometry args={[0.3, 0.012, 6, seg]} />
          </mesh>
        ))}
      </group>
      {/* cylinder sleeve (see-through) with flanges */}
      <group ref={sleeve} position={[0, 1.32, 0.12]}>
        <mesh material={materials.glass}>
          <cylinderGeometry args={[0.34, 0.34, 1.25, seg, 1, true]} />
        </mesh>
        {[-0.62, 0.62].map((y) => (
          <mesh key={y} material={materials.dark} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.36, 0.04, 8, seg]} />
          </mesh>
        ))}
        <mesh material={materials.dark} position={[0, 0.7, 0]}>
          <cylinderGeometry args={[0.42, 0.42, 0.1, 6]} />
        </mesh>
      </group>
    </group>
  )
}
