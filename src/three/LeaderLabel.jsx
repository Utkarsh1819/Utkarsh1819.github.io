import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useSlot } from './stage/slotRuntime'

const v = new THREE.Vector3()

/**
 * CAD-style leader: a label box at a fixed spot of the slot (`at` = [x%, y%]) with a thin
 * line to a 3D anchor point. Pure DOM, updated each frame without React renders.
 */
export default function LeaderLabel({ position, at, title, sub, opacity }) {
  const anchor = useRef()
  const els = useRef(null)
  const slot = useSlot()
  const size = useThree((s) => s.size)

  useLayoutEffect(() => {
    const host = slot.track
    const svgNS = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(svgNS, 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible'
    const line = document.createElementNS(svgNS, 'polyline')
    line.setAttribute('fill', 'none')
    line.setAttribute('stroke', 'var(--cyan)')
    line.setAttribute('stroke-width', '1')
    const dot = document.createElementNS(svgNS, 'circle')
    dot.setAttribute('r', '2.5')
    dot.setAttribute('fill', 'var(--accent)')
    svg.append(line, dot)
    const box = document.createElement('div')
    box.setAttribute('aria-hidden', 'true')
    box.className = 'label-mono pointer-events-none absolute rounded-sm border border-cyan/50 bg-bg/80 px-1.5 py-1 text-[0.52rem] leading-tight whitespace-nowrap text-cyan'
    box.innerHTML = `<span class="block text-fg">${title}</span>${sub ? `<span class="block text-muted">${sub}</span>` : ''}`
    host.append(svg, box)
    els.current = { svg, line, dot, box }
    return () => {
      svg.remove()
      box.remove()
    }
  }, [slot, title, sub])

  useFrame(({ camera }) => {
    const e = els.current
    if (!e || !anchor.current) return
    anchor.current.getWorldPosition(v)
    v.project(camera)
    const ax = (v.x * 0.5 + 0.5) * size.width
    const ay = (-v.y * 0.5 + 0.5) * size.height
    const lx = (at[0] / 100) * size.width
    const ly = (at[1] / 100) * size.height
    const right = lx > size.width / 2
    const bw = e.box.offsetWidth
    e.box.style.transform = `translate(${(right ? lx : lx - bw).toFixed(1)}px, ${(ly - 12).toFixed(1)}px)`
    const kx = right ? lx - 6 : lx + 6
    e.line.setAttribute('points', `${ax.toFixed(1)},${ay.toFixed(1)} ${(kx + (right ? -14 : 14)).toFixed(1)},${ly.toFixed(1)} ${kx.toFixed(1)},${ly.toFixed(1)}`)
    e.dot.setAttribute('cx', ax.toFixed(1))
    e.dot.setAttribute('cy', ay.toFixed(1))
    const o = opacity ? opacity() : 1
    e.svg.style.opacity = o
    e.box.style.opacity = o
  })
  return <group ref={anchor} position={position} />
}
