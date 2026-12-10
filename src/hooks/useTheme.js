import { useCallback, useEffect, useState } from 'react'

const KEY = 'utk-theme'

export function useTheme() {
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme || 'dark',
  )
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'light' ? '#e8f0f9' : '#0d0f12')
    try {
      localStorage.setItem(KEY, theme)
    } catch {
      /* storage may be unavailable */
    }
  }, [theme])
  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])
  return { theme, toggle }
}
