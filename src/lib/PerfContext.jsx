import { createContext, useContext, useMemo } from 'react'
import { detectPerf } from './perf'

const PerfCtx = createContext(null)

export function PerfProvider({ children }) {
  const value = useMemo(() => detectPerf(), [])
  return <PerfCtx.Provider value={value}>{children}</PerfCtx.Provider>
}

export const usePerf = () => useContext(PerfCtx) ?? detectPerf()
