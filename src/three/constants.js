/** Plain constants shared between UI and 3D scenes (no three.js import, keeps the main bundle small). */
export const FIN_TYPES = {
  plate: { label: 'Plate', hot: 1.0 },
  tapered: { label: 'Tapered', hot: 1.03 },
  pin: { label: 'Pin', hot: 0.96 },
  dimpled: { label: 'Dimpled', hot: 0.88 },
}

export const CRITICAL_RPM = 5800
export const ZETA = 0.06

/** Steady-state amplification of a single mode: 1/√((1−r²)² + (2ζr)²). */
export function amplification(rpm) {
  const r = rpm / CRITICAL_RPM
  return 1 / Math.sqrt((1 - r * r) ** 2 + (2 * ZETA * r) ** 2)
}
