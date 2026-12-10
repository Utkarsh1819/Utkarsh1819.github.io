import { m } from 'framer-motion'
import { contact, hireMe } from '../../data/portfolio'
import { useHireMe } from '../../lib/HireMeContext'
import Icon from '../ui/Icons'
import MetalCard, { Depth } from '../ui/MetalCard'
import SectionHeading from '../ui/SectionHeading'
import SparkButton from '../ui/SparkButton'

export default function Contact() {
  const { openHireMe } = useHireMe()
  const channels = [
    { key: 'email', icon: 'mail', label: 'EMAIL', value: contact.email, href: `mailto:${contact.email}` },
    { key: 'phone', icon: 'phone', label: 'PHONE', value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, '')}` },
    { key: 'linkedin', icon: 'linkedin', label: 'LINKEDIN', value: 'utkarsh-shrivastava', href: contact.linkedin, ext: true },
    { key: 'whatsapp', icon: 'whatsapp', label: 'WHATSAPP', value: 'Chat on WhatsApp', href: contact.whatsapp, ext: true, filled: true, color: 'text-[#25D366]' },
    { key: 'loc', icon: 'pin', label: 'LOCATION', value: contact.location },
  ]

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading index={6} label="CONTACT" title={hireMe.heading} kicker={hireMe.kicker} />
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <m.div initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="min-w-0">
            <MetalCard className="flex h-full flex-col justify-between gap-8 p-7 sm:p-9">
              <Depth z={30}>
                <p className="label-mono text-accent">MAIN CONTROL // START SEQUENCE</p>
                <p className="mt-4 font-heading text-2xl leading-snug font-bold text-fg sm:text-3xl">
                  Have an internship, role or project in mind?
                </p>
                <p className="mt-3 text-muted">Hit the big orange switch — the request form takes under a minute.</p>
              </Depth>
              <Depth z={50}>
                <SparkButton variant="hire" onClick={openHireMe} aria-haspopup="dialog" className="w-full !py-5 !text-lg sm:w-auto sm:!px-10">
                  Hire Me <Icon name="arrow" className="h-5 w-5" />
                </SparkButton>
              </Depth>
              <Depth z={16} className="flex items-center gap-3 rounded-sm border border-line bg-bg/50 px-3 py-2.5">
                <span className="h-2 w-2 rounded-full bg-[#38e07b] shadow-[0_0_8px_#38e07b]" aria-hidden="true" />
                <span className="label-mono text-[0.6rem] text-muted">STATUS: AVAILABLE FOR INTERNSHIPS & PROJECTS</span>
              </Depth>
            </MetalCard>
          </m.div>

          <m.div initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="min-w-0">
            <MetalCard className="h-full p-6 sm:p-7" maxTilt={4}>
              <p className="label-mono text-muted">I/O CHANNELS</p>
              <ul className="mt-5 space-y-3">
                {channels.map((c) => {
                  const inner = (
                    <>
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-line bg-panel2 ${c.color ?? 'text-accent'}`}>
                        <Icon name={c.icon} filled={c.filled} className="h-[18px] w-[18px]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="label-mono block text-[0.58rem] text-muted">{c.label}</span>
                        <span className={`${c.href ? 'cnc-link' : ''} inline-block text-sm text-fg [overflow-wrap:anywhere]`}>{c.value}</span>
                      </span>
                      {c.href && <Icon name="arrow" className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-accent" />}
                    </>
                  )
                  const cls = 'group flex items-center gap-3 rounded-sm border border-line bg-bg/50 p-3 transition-colors'
                  return (
                    <li key={c.key}>
                      {c.href ? (
                        <a
                          href={c.href}
                          className={`${cls} hover:border-accent`}
                          target={c.ext ? '_blank' : undefined}
                          rel={c.ext ? 'noopener noreferrer' : undefined}
                          aria-label={c.ext ? `${c.label.toLowerCase()}: ${c.value} (opens in a new tab)` : undefined}
                        >
                          {inner}
                        </a>
                      ) : (
                        <div className={cls}>{inner}</div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </MetalCard>
          </m.div>
        </div>
      </div>
    </section>
  )
}
