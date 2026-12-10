import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { createPortal } from '@react-three/fiber'
import * as THREE from 'three'
import { useSlots } from '../../lib/stageStore'
import ErrorBoundary from '../../components/ui/ErrorBoundary'
import { liveSlots, SlotContext } from './slotRuntime'

function SlotPortal({ slot }) {
  const ortho = !!slot.orthographic
  const scene = useMemo(() => new THREE.Scene(), [])
  const camera = useMemo(() => (ortho ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000) : new THREE.PerspectiveCamera(35, 1, 0.1, 200)), [ortho])
  const entry = useMemo(
    () => ({ id: slot.id, scene, camera, track: slot.track, rect: null, visible: false, shown: true, manual: false }),
    [slot.id, scene, camera, slot.track],
  )
  entry.shown = slot.visible !== false
  entry.backdrop = !!slot.backdrop

  // camera config is applied once (interactive controls may move the camera afterwards)
  useLayoutEffect(() => {
    const c = slot.camera || {}
    camera.position.set(...(c.position || [0, 0, 5]))
    if (!ortho && c.fov) camera.fov = c.fov
    if (c.near) camera.near = c.near
    if (c.far) camera.far = c.far
    if (c.zoom) camera.zoom = c.zoom
    camera.lookAt(...(c.target || [0, 0, 0]))
    camera.updateProjectionMatrix()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera])

  useEffect(() => {
    liveSlots.add(entry)
    return () => liveSlots.delete(entry)
  }, [entry])

  const [size, setSize] = useState(() => {
    const r = slot.track.getBoundingClientRect()
    return { width: r.width || 1, height: r.height || 1, top: 0, left: 0 }
  })
  useEffect(() => {
    let t = 0
    const ro = new ResizeObserver(([e]) => {
      clearTimeout(t)
      t = setTimeout(() => {
        const { width, height } = e.contentRect
        setSize((s) => (Math.abs(s.width - width) < 1 && Math.abs(s.height - height) < 1 ? s : { width: width || 1, height: height || 1, top: 0, left: 0 }))
      }, 60)
    })
    ro.observe(slot.track)
    return () => {
      clearTimeout(t)
      ro.disconnect()
    }
  }, [slot.track])

  // pointer → this slot's camera, only while the pointer is over the tracked element
  const compute = useCallback(
    (event, state) => {
      const r = entry.rect
      const x = r ? event.clientX - r.left : -1
      const y = r ? event.clientY - r.top : -1
      if (!r || !entry.visible || x < 0 || y < 0 || x > r.width || y > r.height) state.pointer.set(9, 9)
      else state.pointer.set((x / r.width) * 2 - 1, -(y / r.height) * 2 + 1)
      state.raycaster.setFromCamera(state.pointer, state.camera)
    },
    [entry],
  )

  return createPortal(
    <SlotContext.Provider value={entry}>
      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>{slot.element}</Suspense>
      </ErrorBoundary>
    </SlotContext.Provider>,
    scene,
    { camera, size, events: { compute, priority: 2 } },
  )
}

/** Mounts every registered slot as a portal into the shared canvas. */
export default function Slots() {
  const slots = useSlots()
  return slots.map((s) => <SlotPortal key={s.id} slot={s} />)
}
