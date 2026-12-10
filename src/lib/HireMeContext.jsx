import { createContext, useCallback, useContext, useState } from 'react'

const Ctx = createContext({ open: false, openHireMe: () => {}, closeHireMe: () => {} })

export function HireMeProvider({ children }) {
  const [open, setOpen] = useState(false)
  const openHireMe = useCallback(() => setOpen(true), [])
  const closeHireMe = useCallback(() => setOpen(false), [])
  return <Ctx.Provider value={{ open, openHireMe, closeHireMe }}>{children}</Ctx.Provider>
}

export const useHireMe = () => useContext(Ctx)
