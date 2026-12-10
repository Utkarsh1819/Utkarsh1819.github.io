import { useEffect, useId, useRef, useState } from 'react'
import { removeSlot, upsertSlot, useStageStatus } from '../lib/stageStore'

/**
 * A window onto the site's single WebGL stage (no canvas of its own, no three.js import).
 * While the element is within ~1 viewport of the screen, `scene` (a React.lazy component)
 * is mounted inside the shared canvas and drawn — scissored — exactly over this element.
 * The element itself must stay transparent so the stage shows through.
 *
 *  scene / sceneProps  lazy 3D component + its props (re-sent on every render)
 *  camera              { position, fov, near, far, zoom }  ·  orthographic: 1 unit = 1 CSS px
 *  visible             false hides the slot (e.g. the back of a flipped card)
 *  backdrop            fill the slot with the theme's panel colour before drawing (else the room shows through)
 *  fallback            shown until the stage has drawn, and when WebGL / motion is off
 */
export default function SceneCanvas({
  scene: Scene,
  sceneProps,
  className = '',
  style,
  fallback = null,
  camera,
  orthographic = false,
  visible = true,
  backdrop = false,
  label,
  margin = '100%',
  children,
}) {
  const id = useId()
  const ref = useRef(null)
  const [near, setNear] = useState(false)
  const stage = useStageStatus()
  const live = near && (stage.phase === 'loading' || stage.phase === 'ready')

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: `${margin} 0px ${margin} 0px` })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [margin])

  // (re)register after every render so prop changes reach the 3D scene
  useEffect(() => {
    if (live) upsertSlot(id, { track: ref.current, element: <Scene {...sceneProps} />, camera, orthographic, visible, backdrop })
  })
  useEffect(() => {
    if (!live) return
    return () => removeSlot(id)
  }, [live, id])

  const drawn = live && stage.phase === 'ready'
  return (
    <div ref={ref} className={className} style={style} role={label ? 'img' : undefined} aria-label={label} data-stage-slot="">
      {!drawn && fallback}
      {children}
    </div>
  )
}
