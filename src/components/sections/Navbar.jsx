import SoundToggle from '../ui/SoundToggle'
import { useEffect, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { contact, navLinks, profile, site } from '../../data/portfolio'
import { useHireMe } from '../../lib/HireMeContext'
import { SpinningGear } from '../ui/Gear'
import Icon from '../ui/Icons'

export default function Navbar({ theme, onToggleTheme }) {
  const [active, setActive] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const { openHireMe } = useHireMe()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    ;['hero', ...navLinks.map((l) => l.id)].forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => {
      window.removeEventListener('scroll', onScroll)
      io.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled || open ? 'border-b border-line bg-bg/80 backdrop-blur-md' : 'border-b border-transparent'
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:bg-accent focus:px-3 focus:py-2 focus:text-on-accent">
        Skip to content
      </a>
      <nav aria-label="Primary" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <a href="#hero" className="group flex items-center gap-2.5">
          <SpinningGear teeth={10} slow className="h-7 w-7 text-accent" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-widest text-fg">{profile.initials}</span>
            <span className="label-mono text-[0.55rem] text-muted">{site.drawingNo}</span>
          </span>
          <span className="sr-only">— {profile.name}, back to top</span>
        </a>

        <ul className="hidden items-center gap-0.5 lg:flex">
          {navLinks.map((l) => (
            <li key={l.id}>
              <a
                href={`#${l.id}`}
                aria-current={active === l.id ? 'location' : undefined}
                className={`relative px-2.5 py-2 font-display text-[0.8rem] font-medium tracking-wider uppercase transition-colors ${
                  active === l.id ? 'text-accent' : 'text-muted hover:text-fg'
                }`}
              >
                {l.label}
                {active === l.id && (
                  <m.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} className="absolute inset-x-3 -bottom-0.5 h-0.5 bg-accent shadow-[0_0_8px_var(--accent)]" />
                )}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <a
            href={contact.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn profile (opens in a new tab)"
            className="switch hidden h-9 w-9 items-center justify-center rounded-sm border border-line bg-panel2 text-fg hover:border-cyan hover:text-cyan sm:flex"
          >
            <Icon name="linkedin" className="h-4 w-4" />
          </a>
          <SoundToggle />
          <button
            type="button"
            onClick={onToggleTheme}
            className="switch flex h-9 w-9 items-center justify-center rounded-sm border border-line bg-panel2 text-fg hover:border-cyan hover:text-cyan"
            aria-label={theme === 'dark' ? 'Switch to light blueprint theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Blueprint paper theme' : 'Graphite theme'}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={openHireMe}
            aria-haspopup="dialog"
            className="switch glow-orange flex h-9 items-center gap-1.5 rounded-sm border border-accent bg-accent px-3 font-display text-xs font-bold tracking-wider text-on-accent uppercase hover:brightness-110 sm:px-4 sm:text-sm"
          >
            Hire Me
          </button>
          <button
            type="button"
            className="switch flex h-9 w-9 items-center justify-center rounded-sm border border-line bg-panel2 text-fg lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? 'close' : 'menu'} className="h-4 w-4" />
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <m.ul
            id="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-line bg-bg/95 lg:hidden"
          >
            {navLinks.map((l, i) => (
              <li key={l.id}>
                <a
                  href={`#${l.id}`}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 px-6 py-3.5 font-display text-base font-medium tracking-wider uppercase ${
                    active === l.id ? 'text-accent' : 'text-fg'
                  }`}
                >
                  <span className="label-mono text-muted">0{i + 1}</span>
                  {l.label}
                </a>
              </li>
            ))}
            <li className="flex gap-3 px-6 py-4">
              <a href={contact.linkedin} target="_blank" rel="noopener noreferrer" className="label-mono flex items-center gap-2 text-cyan">
                <Icon name="linkedin" /> LinkedIn
              </a>
              <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" className="label-mono flex items-center gap-2 text-[#25D366]">
                <Icon name="whatsapp" filled /> WhatsApp
              </a>
            </li>
          </m.ul>
        )}
      </AnimatePresence>
    </header>
  )
}
