import { createContext, useContext } from 'react'

export const QUALITY = {
  high: { tier: 'high', dpr: [1, 1.5], postfx: true, particles: 1, shafts: true },
  medium: { tier: 'medium', dpr: [1, 1.15], postfx: true, particles: 0.5, shafts: true },
  low: { tier: 'low', dpr: [0.75, 1], postfx: false, particles: 0.25, shafts: false },
}
const ORDER = ['low', 'medium', 'high']
export const lowerTier = (a, b) => ORDER[Math.min(ORDER.indexOf(a), ORDER.indexOf(b))]
export const stepDown = (t) => ORDER[Math.max(0, ORDER.indexOf(t) - 1)]

export const QualityContext = createContext(QUALITY.medium)
export const useQuality = () => useContext(QualityContext)
