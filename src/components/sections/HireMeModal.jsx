import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { contact, hireMe } from '../../data/portfolio'
import { useHireMe } from '../../lib/HireMeContext'
import { provider, sendMessage } from '../../lib/sendMessage'
import { pauseScroll, resumeScroll } from '../../lib/smoothScroll'
import { celebrate } from '../../lib/machineBus'
import { play } from '../../lib/sound'
import Icon from '../ui/Icons'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function Led({ on, color = '#38e07b', label }) {
  return (
    <span className="flex items-center gap-1.5" title={label}>
      <span
        aria-hidden="true"
        className="inline-block h-2.5 w-2.5 rounded-full border border-black/40 transition-all"
        style={{ background: on ? color : '#2a2f35', boxShadow: on ? `0 0 10px ${color}, inset 0 -1px 2px rgba(0,0,0,.3)` : 'inset 0 1px 2px rgba(0,0,0,.6)' }}
      />
      {label && <span className="label-mono text-[0.55rem] text-muted">{label}</span>}
    </span>
  )
}

/** Industrial toggle switch (lever flips up when on). Used as a radio option. */
function ToggleSwitch({ label, checked, onSelect, index }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      tabIndex={checked || index === 0 ? 0 : -1}
      className={`group flex flex-col items-center gap-2 rounded-sm border px-2 py-3 transition-colors ${checked ? 'border-accent bg-accent/10' : 'border-line bg-bg/50 hover:border-cyan'}`}
    >
      {/* 3D bat-handle toggle: the lever pivots on its boss (transform only) */}
      <span className="relative h-12 w-7 rounded-sm border border-black/50 bg-[linear-gradient(180deg,#2a2f35,#14171b)] shadow-[inset_0_2px_6px_rgba(0,0,0,.7)]" style={{ perspective: '120px' }}>
        <span className="absolute top-1/2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_35%,#eef1f4,#5a626c)] shadow-[0_1px_2px_rgba(0,0,0,.7)]" />
        <span
          className="absolute bottom-1/2 left-1/2 -ml-[5px] h-[22px] w-[10px] origin-bottom rounded-t-full transition-transform duration-200 ease-[cubic-bezier(.34,1.8,.64,1)]"
          style={{
            transform: `rotateX(${checked ? 0 : 180}deg)`,
            background: 'linear-gradient(90deg,#6b737d,#eef1f4 45%,#9aa3ad 60%,#3b424b)',
            boxShadow: '0 2px 3px rgba(0,0,0,.6)',
          }}
        />
      </span>
      <Led on={checked} color="#ff8a3d" />
      <span className={`label-mono text-[0.58rem] ${checked ? 'text-accent' : 'text-muted'}`}>{label}</span>
    </button>
  )
}

const inputCls =
  'w-full rounded-sm border border-line bg-bg/70 px-3.5 py-2.5 text-fg shadow-[inset_0_2px_6px_rgba(0,0,0,0.35)] placeholder:text-muted/70 transition-colors focus:border-cyan focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-cyan/30 aria-[invalid=true]:border-accent'

function Panel({ onClose }) {
  const types = hireMe.opportunityTypes
  const empty = { name: '', email: '', company: '', opportunity: types[0], message: '', website: '' }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle')
  const dialogRef = useRef(null)
  const firstRef = useRef(null)

  const valid = { name: form.name.trim().length > 1, email: EMAIL_RE.test(form.email), message: form.message.trim().length >= 10 }

  useEffect(() => {
    const prev = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    pauseScroll()
    setTimeout(() => firstRef.current?.focus(), 50)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') {
        const f = dialogRef.current.querySelectorAll('a[href], button:not([disabled]), input:not([tabindex="-1"]), textarea, [tabindex="0"]')
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      resumeScroll()
      document.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [onClose])

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const onRadioKey = (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const i = types.indexOf(form.opportunity)
    const next = types[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : types.length - 1)) % types.length]
    setForm((f) => ({ ...f, opportunity: next }))
    setTimeout(() => e.currentTarget.querySelector('[aria-checked="true"]')?.focus(), 0)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (form.website) return // honeypot
    const errs = {}
    if (!valid.name) errs.name = 'Please enter your name.'
    if (!valid.email) errs.email = 'Please enter a valid email address.'
    if (!valid.message) errs.message = 'Message should be at least 10 characters.'
    setErrors(errs)
    if (Object.keys(errs).length) {
      document.getElementById(`hm-${Object.keys(errs)[0]}`)?.focus()
      return
    }
    setStatus('sending')
    try {
      const r = await sendMessage(form, contact.email)
      setStatus(r)
      if (r === 'sent' || r === 'mailto') {
        celebrate() // machine-room lights go green + spark burst
        play('clunk')
      }
      if (r === 'sent') setForm(empty)
    } catch {
      setStatus('error')
    }
  }

  const statusMsg = {
    sending: 'Transmitting…',
    sent: 'Message received — I’ll get back to you soon.',
    mailto: 'Opening your email app to send the message…',
    error: `Transmission failed. Please email me at ${contact.email}.`,
  }[status]

  return (
    <m.div
      data-lenis-prevent
      className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/75 p-2 backdrop-blur-sm sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <m.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hire-title"
        initial={{ y: 40, scale: 0.96, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: 30, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="brushed relative my-auto w-full max-w-2xl rounded-md border border-line shadow-2xl"
      >
        {['top-3 left-3', 'top-3 right-3', 'bottom-3 left-3', 'bottom-3 right-3'].map((p) => (
          <span key={p} aria-hidden="true" className={`rivet absolute ${p}`} />
        ))}
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <div>
            <p className="label-mono text-[0.6rem] text-accent">CONTROL PANEL // HIRE-REQ-01</p>
            <h2 id="hire-title" className="mt-1 font-heading text-xl font-bold text-fg sm:text-2xl">
              Hire Me
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-3 sm:flex">
              <Led on={status !== 'error'} label="PWR" />
              <Led on={status === 'sending'} color="#ffb020" label="TX" />
              <Led on={status === 'error'} color="#ff3d3d" label="ERR" />
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Hire Me form"
              className="switch flex h-9 w-9 items-center justify-center rounded-sm border border-line bg-panel2 text-fg hover:border-accent hover:text-accent"
            >
              <Icon name="close" />
            </button>
          </div>
        </div>

        <form onSubmit={submit} noValidate className="space-y-5 p-6">
          <fieldset>
            <legend className="label-mono mb-2 text-fg">Opportunity type</legend>
            <div role="radiogroup" aria-label="Opportunity type" onKeyDown={onRadioKey} className="grid grid-cols-4 gap-2">
              {types.map((t, i) => (
                <ToggleSwitch key={t} index={i} label={t} checked={form.opportunity === t} onSelect={() => setForm((f) => ({ ...f, opportunity: t }))} />
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              ['name', 'Name', 'Your name', 'name', 'text'],
              ['email', 'Email', 'you@company.com', 'email', 'email'],
            ].map(([k, label, ph, ac, type]) => (
              <div key={k}>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor={`hm-${k}`} className="label-mono text-fg">{label} *</label>
                  <Led on={valid[k]} />
                </div>
                <input
                  ref={k === 'name' ? firstRef : undefined}
                  id={`hm-${k}`}
                  type={type}
                  autoComplete={ac}
                  className={inputCls}
                  value={form[k]}
                  onChange={set(k)}
                  placeholder={ph}
                  aria-invalid={!!errors[k]}
                  aria-describedby={errors[k] ? `hm-${k}-err` : undefined}
                  required
                />
                {errors[k] && <p id={`hm-${k}-err`} className="mt-1 text-xs text-accent">{errors[k]}</p>}
              </div>
            ))}
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="hm-company" className="label-mono text-fg">Company / organisation</label>
              <Led on={form.company.trim().length > 1} color="#3fb6ff" />
            </div>
            <input id="hm-company" autoComplete="organization" className={inputCls} value={form.company} onChange={set('company')} placeholder="Optional" />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="hm-message" className="label-mono text-fg">Message *</label>
              <Led on={valid.message} />
            </div>
            <textarea
              id="hm-message"
              rows={4}
              className={`${inputCls} resize-y`}
              value={form.message}
              onChange={set('message')}
              placeholder={`Tell me about the ${form.opportunity.toLowerCase()}…`}
              aria-invalid={!!errors.message}
              aria-describedby={errors.message ? 'hm-message-err' : undefined}
              required
            />
            {errors.message && <p id="hm-message-err" className="mt-1 text-xs text-accent">{errors.message}</p>}
          </div>
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} className="hidden" aria-hidden="true" />
          <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
            <button type="submit" disabled={status === 'sending'} className="mushroom group/m flex items-center gap-3 disabled:opacity-60" aria-label={status === 'sending' ? 'Transmitting' : 'Send message'}>
              <span aria-hidden="true" className="mushroom-collar">
                <span className="mushroom-cap" />
              </span>
              <span className="label-mono text-left text-[0.62rem] leading-tight text-fg">
                {status === 'sending' ? 'TRANSMITTING…' : 'PRESS TO'}
                <br />
                <span className="font-display text-base font-bold tracking-widest text-accent">SEND</span>
              </span>
            </button>
            <p role="status" aria-live="polite" className={`text-sm ${status === 'error' ? 'text-accent' : 'text-muted'}`}>
              {statusMsg}
            </p>
          </div>
          {provider === 'mailto' && import.meta.env.DEV && (
            <p className="label-mono text-[0.55rem] text-muted">DEV NOTE: no form service configured in .env — falls back to mailto.</p>
          )}
        </form>
      </m.div>
    </m.div>
  )
}

export default function HireMeModal() {
  const { open, closeHireMe } = useHireMe()
  return <AnimatePresence>{open && <Panel onClose={closeHireMe} />}</AnimatePresence>
}
