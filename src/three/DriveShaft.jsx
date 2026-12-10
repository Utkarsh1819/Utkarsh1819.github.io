import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const easeOutBack = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2)

function Bearing({ materials, hi }) {
  const balls = 10
  return (
    <group>
      <mesh material={materials.steel}>
        <torusGeometry args={[24, 6, hi ? 14 : 8, hi ? 48 : 20]} />
      </mesh>
      <group name="cage">
        {Array.from({ length: balls }, (_, i) => {
          const a = (i / balls) * Math.PI * 2
          return (
            <mesh key={i} material={materials.brass} position={[17 * Math.cos(a), 17 * Math.sin(a), 0]}>
              <sphereGeometry args={[5.2, hi ? 16 : 8, hi ? 12 : 6]} />
            </mesh>
          )
        })}
      </group>
      <mesh material={materials.hot}>
        <torusGeometry args={[11.5, 2.4, 8, hi ? 40 : 16]} />
      </mesh>
    </group>
  )
}

function Pulley({ materials, hi }) {
  const geo = useMemo(() => {
    const p = [[9, -12], [32, -12], [34, -9], [26, 0], [34, 9], [32, 12], [9, 12]].map(([x, y]) => new THREE.Vector2(x, y))
    return new THREE.LatheGeometry(p, hi ? 48 : 20)
  }, [hi])
  return (
    <group rotation={[Math.PI / 2, 0, 0]}>
      <mesh geometry={geo} material={materials.brushed} />
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} material={materials.dark} rotation={[0, (i / 5) * Math.PI * 2, 0]} position={[0, 0, 0]}>
          <boxGeometry args={[40, 3, 4]} />
        </mesh>
      ))}
      <mesh material={materials.hot}>
        <torusGeometry args={[26.5, 1.2, 6, hi ? 40 : 16]} />
      </mesh>
    </group>
  )
}

/**
 * Education timeline shaft (orthographic, 1 unit = 1 CSS px).
 * `nodes` are milestone y-offsets (px from the top of the canvas); `revealed[i]` spins a bearing into place.
 */
export default function DriveShaft({ height, nodes, revealed, materials, detail = 'high', animate = true }) {
  const hi = detail === 'high'
  const shaft = useRef()
  const nodeRefs = useRef([])
  const prog = useRef(nodes.map(() => 0))
  const lastScroll = useRef(typeof window !== 'undefined' ? window.scrollY : 0)
  const spinV = useRef(0)
  const narrow = useThree((st) => st.size.width) < 100
  const k = narrow ? 0.78 : 1

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const y = window.scrollY
    const dy = y - lastScroll.current
    lastScroll.current = y
    spinV.current = THREE.MathUtils.lerp(spinV.current, dy, 0.15)
    const ang = y * 0.012
    if (shaft.current) shaft.current.rotation.y = ang
    nodes.forEach((_, i) => {
      const g = nodeRefs.current[i]
      if (!g) return
      const target = revealed[i] || !animate ? 1 : 0
      prog.current[i] = animate ? THREE.MathUtils.lerp(prog.current[i], target, dt * 3) : target
      const p = prog.current[i]
      const s = Math.max(0.0001, easeOutBack(Math.min(p, 1)))
      g.scale.setScalar(s * k)
      g.rotation.y = ang * 0.9 + (1 - p) * 8
      const cage = g.getObjectByName('cage')
      if (cage) cage.rotation.z = ang * 0.45
    })
  })

  const toY = (px) => height / 2 - px

  // flat belt running down the shaft between the first and last pulley — moves with scroll
  const beltTex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 4
    c.height = 32
    const g = c.getContext('2d')
    g.fillStyle = '#23272d'
    g.fillRect(0, 0, 4, 32)
    g.fillStyle = '#ff6b1a'
    g.fillRect(0, 0, 4, 5)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }, [])
  useEffect(() => () => beltTex.dispose(), [beltTex])
  const y0 = nodes.length ? toY(nodes[0]) : 0
  const y1 = nodes.length ? toY(nodes[nodes.length - 1]) : 0
  const beltLen = Math.abs(y0 - y1)
  beltTex.repeat.set(1, beltLen / 26)
  useFrame(() => {
    beltTex.offset.y = -window.scrollY / 26
  })

  return (
    <group>
      <group ref={shaft}>
        <mesh material={materials.steel}>
          <cylinderGeometry args={[8, 8, height, hi ? 28 : 12]} />
        </mesh>
        {/* keyway + flats so rotation reads clearly */}
        <mesh material={materials.black} position={[7.4, 0, 0]}>
          <boxGeometry args={[2.4, height, 3]} />
        </mesh>
        {Array.from({ length: Math.floor(height / 140) }, (_, i) => (
          <mesh key={i} material={materials.dark} position={[0, toY(70 + i * 140), 0]}>
            <cylinderGeometry args={[9.5, 9.5, 5, hi ? 24 : 10]} />
          </mesh>
        ))}
      </group>
      {beltLen > 0 && (
        <group position={[0, (y0 + y1) / 2, -2]}>
          {[-31, 31].map((x) => (
            <mesh key={x} position={[x * k, 0, 0]}>
              <planeGeometry args={[7 * k, beltLen]} />
              <meshStandardMaterial map={beltTex} roughness={0.7} metalness={0.2} />
            </mesh>
          ))}
        </group>
      )}
      {nodes.map((px, i) => (
        <group key={i} ref={(el) => (nodeRefs.current[i] = el)} position={[0, toY(px), 0]}>
          {/* tilt the race toward the viewer so it reads as a ring around the shaft */}
          <group rotation={[Math.PI / 2 - 0.45, 0, 0]}>
            {i % 2 === 1 ? <Pulley materials={materials} hi={hi} /> : <Bearing materials={materials} hi={hi} />}
          </group>
        </group>
      ))}
    </group>
  )
}
