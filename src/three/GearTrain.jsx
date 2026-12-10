import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { resolveTrain } from '../lib/gearMath'
import Gear from './Gear'

/**
 * A chain of correctly meshing 3D gears. Spin direction and speed follow the
 * tooth ratio (see lib/gearMath.resolveTrain). `angleRef.current` (radians) is the
 * driver angle — pass one in to synchronise other mechanisms with the train.
 */
export default function GearTrain({
  spec,
  m = 0.1,
  depth = 0.25,
  speed = 0.6,
  materials,
  angleRef,
  speedRef,
  explodeRef,
  animate = true,
  detail = 'high',
  onGearOver,
  onGearOut,
  highlight = -1,
  highlightMaterial,
  ...props
}) {
  const gears = useMemo(() => resolveTrain(spec, m), [spec, m])
  const refs = useRef([])
  const local = useRef(0)
  const angle = angleRef ?? local

  useFrame((_, dt) => {
    if (animate) angle.current += Math.min(dt, 0.05) * speed * (speedRef?.current ?? 1)
    gears.forEach((g, i) => {
      const el = refs.current[i]
      if (!el) return
      el.rotation.z = -THREE.MathUtils.degToRad(g.offset) - g.ratio * angle.current
      if (explodeRef && g.ex) {
        const e = explodeRef.current
        el.position.set(g.x + g.ex[0] * e, -g.y + g.ex[1] * e, (g.z ?? 0) + g.ex[2] * e)
      }
    })
  })

  return (
    <group {...props}>
      {gears.map((g, i) => (
        <Gear
          key={i}
          ref={(el) => (refs.current[i] = el)}
          teeth={g.teeth}
          m={m}
          depth={g.depth ?? depth}
          detail={detail}
          position={[g.x, -g.y, g.z ?? 0]}
          material={i === highlight && highlightMaterial ? highlightMaterial : materials[g.mat ?? (i % 2 ? 'steel' : 'brushed')]}
          hubMaterial={materials.dark}
          onPointerOver={onGearOver ? (e) => (e.stopPropagation(), onGearOver(i)) : undefined}
          onPointerOut={onGearOut ? () => onGearOut(i) : undefined}
        />
      ))}
    </group>
  )
}
