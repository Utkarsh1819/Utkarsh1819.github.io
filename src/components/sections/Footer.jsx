import { contact, footer, site } from '../../data/portfolio'
import { SpinningGear } from '../ui/Gear'
import Icon from '../ui/Icons'

export default function Footer() {
  const links = [
    { href: contact.linkedin, icon: 'linkedin', label: 'LinkedIn', ext: true },
    { href: contact.whatsapp, icon: 'whatsapp', label: 'WhatsApp', ext: true, filled: true },
    { href: `mailto:${contact.email}`, icon: 'mail', label: 'Email' },
  ]
  return (
    <footer className="relative border-t border-line bg-bg/60 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-4 py-8 pb-24 sm:flex-row sm:px-6 sm:pb-8">
        <div className="flex items-center gap-2.5 text-sm text-muted">
          <SpinningGear teeth={9} className="h-9 w-9 shrink-0 text-accent" />
          <p>{footer.text}</p>
        </div>
        <ul className="flex items-center gap-2">
          {links.map((l) => (
            <li key={l.label}>
              <a
                href={l.href}
                target={l.ext ? '_blank' : undefined}
                rel={l.ext ? 'noopener noreferrer' : undefined}
                aria-label={l.ext ? `${l.label} (opens in a new tab)` : l.label}
                className="switch flex h-9 w-9 items-center justify-center rounded-sm border border-line bg-panel2 text-muted hover:border-accent hover:text-accent"
              >
                <Icon name={l.icon} filled={l.filled} className="h-4 w-4" />
              </a>
            </li>
          ))}
        </ul>
        <p className="label-mono text-center text-[0.6rem] text-muted">
          {site.drawingNo} · {site.revision} · <a href="#hero" className="cnc-link hover:text-accent">↑ TOP</a>
        </p>
      </div>
    </footer>
  )
}
