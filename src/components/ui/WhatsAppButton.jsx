import { contact } from '../../data/portfolio'
import Icon from './Icons'

/** Floating WhatsApp chat button (bottom-right, every page). */
export default function WhatsAppButton() {
  return (
    <a
      href={contact.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp (opens in a new tab)"
      className="group fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6"
      style={{ perspective: '600px' }}
    >
      <span aria-hidden="true" className="absolute inset-0 rounded-full bg-[#25D366] motion-safe:animate-[wa-pulse_2s_ease-out_infinite]" />
      <span className="wa-bob relative block">
        <span
          className="wa-coin relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white group-active:translate-y-1"
          style={{ boxShadow: '0 5px 0 #128c4a, 0 10px 20px -6px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.35), inset 0 0 0 3px rgba(255,255,255,.18)' }}
        >
          <Icon name="whatsapp" filled className="h-7 w-7" />
        </span>
      </span>
      <span className="label-mono pointer-events-none absolute top-1/2 right-[calc(100%+12px)] -translate-y-1/2 translate-x-2 rounded-sm border border-line bg-panel px-2.5 py-1.5 text-[0.62rem] whitespace-nowrap text-fg opacity-0 shadow-lg transition-all group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
        Chat on WhatsApp
      </span>
    </a>
  )
}
