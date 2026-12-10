/**
 * Gear geometry + meshing maths.
 * All gears in a train share the same module `m` so pitch radius r = m·N/2
 * and centre distance between meshing gears = r1 + r2.
 */

export const pitchRadius = (teeth, module = 4) => (module * teeth) / 2

/** SVG path for a spur gear centred on (0,0) with a tooth centred at angle 0. */
export function gearPath(teeth, module = 4, holeRatio = 0.28) {
  const r = pitchRadius(teeth, module)
  const ra = r + module // addendum (tip) radius
  const rf = r - 1.25 * module // dedendum (root) radius
  const P = (Math.PI * 2) / teeth
  const pt = (rad, a) => `${(rad * Math.cos(a)).toFixed(2)} ${(rad * Math.sin(a)).toFixed(2)}`
  let d = ''
  for (let i = 0; i < teeth; i++) {
    const c = i * P
    const a0 = c - P / 2
    const a1 = c - 0.29 * P
    const a2 = c - 0.14 * P
    const a3 = c + 0.14 * P
    const a4 = c + 0.29 * P
    d += i === 0 ? `M ${pt(rf, a0)} ` : `L ${pt(rf, a0)} `
    d += `A ${rf} ${rf} 0 0 1 ${pt(rf, a1)} `
    d += `L ${pt(ra, a2)} `
    d += `A ${ra} ${ra} 0 0 1 ${pt(ra, a3)} `
    d += `L ${pt(rf, a4)} `
    d += `A ${rf} ${rf} 0 0 1 ${pt(rf, c + P / 2)} `
  }
  d += 'Z '
  // centre bore (counter-wound circle so fill-rule evenodd cuts it out)
  const h = Math.max(rf * holeRatio, 3)
  d += `M ${h} 0 A ${h} ${h} 0 1 0 ${-h} 0 A ${h} ${h} 0 1 0 ${h} 0 Z`
  return d
}

/** Lightening holes between hub and rim, for larger gears. */
export function webHoles(teeth, module = 4, count = 5) {
  const r = pitchRadius(teeth, module)
  const rf = r - 1.25 * module
  const ringR = rf * 0.58
  const holeR = rf * 0.2
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + Math.PI / count
    return { cx: ringR * Math.cos(a), cy: ringR * Math.sin(a), r: holeR }
  })
}

/**
 * Resolve a chain of meshing gears.
 * spec: [{ teeth, angle? }, ...] — gear i (i>0) meshes with gear `parent` (default i-1)
 * placed at `angle` degrees from the parent's centre.
 * Returns [{ teeth, x, y, r, offset, ratio }] where rotation(t) = offset + ratio·driver(t).
 */
export function resolveTrain(spec, module = 4, origin = { x: 0, y: 0 }) {
  const out = []
  spec.forEach((g, i) => {
    const r = pitchRadius(g.teeth, module)
    if (i === 0) {
      out.push({ ...g, x: origin.x, y: origin.y, r, offset: g.offset ?? 0, ratio: 1 })
      return
    }
    const p = out[g.parent ?? i - 1]
    const th = g.angle ?? 0
    const rad = (th * Math.PI) / 180
    const dist = p.r + r
    const N1 = p.teeth
    const N2 = g.teeth
    // Mesh condition (see README → "gear maths"): tooth of parent faces a gap of child.
    const offset = th + 180 - 180 / N2 + (th - p.offset) * (N1 / N2)
    out.push({
      ...g,
      x: p.x + dist * Math.cos(rad),
      y: p.y + dist * Math.sin(rad),
      r,
      offset,
      ratio: -p.ratio * (N1 / N2),
    })
  })
  return out
}
