import { useRef } from 'react'
import { useFinePointer, useReducedMotionPref } from '../../hooks/useMedia'

/** Content layer at a given Z depth inside a MetalCard (parallax while tilting). */
export function Depth({ z = 20, as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag className={className} style={{ transform: `translateZ(${z}px)`, transformStyle: 'preserve-3d' }} {...rest}>
      {children}
    </Tag>
  )
}

/**
 * Brushed-metal panel that tilts in 3D toward the cursor, with a moving specular
 * band, an orange edge glow and parallax depth layers (<Depth z={…}>).
 * `hollow` drops the opaque face so a 3D stage slot inside it shows through.
 */
export default function MetalCard({ as: Tag = 'div', children, className = '', rivets = true, tilt = true, maxTilt = 8, baseTransform = '', hollow = false, ...rest }) {
  const ref = useRef(null)
  const fine = useFinePointer()
  const reduced = useReducedMotionPref()
  // hollow cards hold a 3D slot: no opaque face, and no tilt (the slot must stay screen-aligned)
  const canTilt = tilt && fine && !reduced && !hollow

  const onMove = (e) => {
    if (!canTilt) return
    const el = ref.current
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    el.style.transform = `${baseTransform} perspective(1000px) rotateX(${(-py * maxTilt).toFixed(2)}deg) rotateY(${(px * maxTilt).toFixed(2)}deg)`
    el.style.setProperty('--mx', `${(px + 0.5) * 100}%`)
    el.style.setProperty('--my', `${(py + 0.5) * 100}%`)
    el.style.setProperty('--shine', `${(px + 0.5) * 140 - 20}%`)
  }
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = baseTransform
  }

  return (
    <Tag
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ transformStyle: 'preserve-3d', transform: baseTransform || undefined }}
      className={`group/card ${hollow ? '' : 'brushed'} engraved relative rounded-md border border-line shadow-[var(--shadow)] transition-[transform,border-color,box-shadow] duration-300 ease-out will-change-transform hover:border-accent/60 hover:shadow-[0_0_0_1px_color-mix(in_srgb,var(--accent)_35%,transparent),0_0_32px_-6px_color-mix(in_srgb,var(--accent)_55%,transparent)] ${className}`}
      {...rest}
    >
      {/* specular band sweeping across the brushed surface */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-md opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
      >
        <span
          className="absolute inset-y-0 w-[45%] -skew-x-12"
          style={{
            left: 'var(--shine, -50%)',
            transform: 'translateX(-50%)',
            background: 'linear-gradient(90deg, transparent, color-mix(in srgb, var(--sheen) 220%, transparent), transparent)',
            mixBlendMode: 'screen',
          }}
        />
        <span
          className="absolute inset-0"
          style={{ background: 'radial-gradient(420px circle at var(--mx,50%) var(--my,50%), color-mix(in srgb, var(--accent) 10%, transparent), transparent 45%)' }}
        />
      </span>
      {rivets && (
        <>
          <span aria-hidden="true" className="rivet absolute top-2.5 left-2.5" />
          <span aria-hidden="true" className="rivet absolute top-2.5 right-2.5" />
          <span aria-hidden="true" className="rivet absolute bottom-2.5 left-2.5" />
          <span aria-hidden="true" className="rivet absolute right-2.5 bottom-2.5" />
        </>
      )}
      <div className="relative" style={{ transformStyle: 'preserve-3d' }}>
        {children}
      </div>
    </Tag>
  )
}
