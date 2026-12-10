import * as THREE from 'three'

/** 2D involute-like spur gear outline (y-up), tooth centred at angle 0. */
export function gearShape(teeth, m, { bore = 0.3, holes = true } = {}) {
  const r = (m * teeth) / 2
  const ra = r + m
  const rf = r - 1.25 * m
  const P = (Math.PI * 2) / teeth
  const s = new THREE.Shape()
  for (let i = 0; i < teeth; i++) {
    const c = i * P
    const pts = [
      [rf, c - P / 2],
      [rf, c - 0.29 * P],
      [ra, c - 0.14 * P],
      [ra, c + 0.14 * P],
      [rf, c + 0.29 * P],
    ]
    pts.forEach(([rad, a], j) => {
      const x = rad * Math.cos(a)
      const y = -rad * Math.sin(a) // mirror so angles match the SVG maths in lib/gearMath
      if (i === 0 && j === 0) s.moveTo(x, y)
      else s.lineTo(x, y)
    })
  }
  s.closePath()
  const hole = new THREE.Path()
  hole.absarc(0, 0, rf * bore, 0, Math.PI * 2, true)
  s.holes.push(hole)
  if (holes && teeth >= 18) {
    const n = teeth >= 28 ? 6 : 5
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + Math.PI / n
      const h = new THREE.Path()
      h.absarc(rf * 0.62 * Math.cos(a), rf * 0.62 * Math.sin(a), rf * 0.17, 0, Math.PI * 2, true)
      s.holes.push(h)
    }
  }
  return s
}

const cache = new Map()
/** Extruded gear geometry centred on z = 0, cached by parameters. */
export function gearGeometry(teeth, m, depth, { detail = 'high', bore, holes } = {}) {
  const key = [teeth, m, depth, detail, bore, holes].join('|')
  if (cache.has(key)) return cache.get(key)
  const hi = detail === 'high'
  const g = new THREE.ExtrudeGeometry(gearShape(teeth, m, { bore, holes }), {
    depth,
    bevelEnabled: hi,
    bevelSize: m * 0.12,
    bevelThickness: m * 0.12,
    bevelSegments: 1,
    curveSegments: hi ? 10 : 4,
  })
  g.translate(0, 0, -depth / 2)
  g.computeVertexNormals()
  cache.set(key, g)
  return g
}
