import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useSlot } from './stage/slotRuntime'

const v = new THREE.Vector3()

/**
 * Lightweight HTML label pinned to a 3D point (no extra React root, unlike drei <Html>).
 * `lines`: [{ text, className }] · `opacity`: optional () => number, evaluated every frame.
 */
export default function ScreenLabel({ position, lines, className = '', opacity, anchor = 'center' }) {
  const anchorRef = useRef()
  const el = useRef(null)
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const slot = useSlot()

  useLayoutEffect(() => {
    // inside a slot: pin to the tracked page element; otherwise to the stage wrapper
    const host = slot ? slot.track : gl.domElement.parentElement
    const div = document.createElement('div')
    div.setAttribute('aria-hidden', 'true')
    div.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;will-change:transform;'
    host.appendChild(div)
    el.current = div
    return () => div.remove()
  }, [gl, slot])

  useEffect(() => {
    const div = el.current
    if (!div) return
    div.className = className
    div.replaceChildren(
      ...lines.map((l) => {
        const p = document.createElement('p')
        p.className = l.className ?? ''
        p.textContent = l.text
        return p
      }),
    )
  }, [lines, className])

  useFrame(({ camera }) => {
    const div = el.current
    if (!div || !anchorRef.current) return
    anchorRef.current.getWorldPosition(v)
    v.project(camera)
    const x = ((v.x + 1) / 2) * size.width
    const y = ((1 - v.y) / 2) * size.height
    const shift = anchor === 'center' ? 'translate(-50%,-50%)' : anchor === 'right' ? 'translate(-100%,-50%)' : 'translate(0,-50%)'
    div.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${shift}`
    if (opacity) div.style.opacity = opacity().toFixed(3)
    div.style.visibility = v.z > 1 ? 'hidden' : 'visible'
  })

  return <group ref={anchorRef} position={position} />
}
