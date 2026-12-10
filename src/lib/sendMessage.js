/**
 * Contact form delivery. Configure ONE of these in .env (see .env.example):
 *  • Formspree  → VITE_FORMSPREE_ID
 *  • EmailJS    → VITE_EMAILJS_SERVICE_ID, VITE_EMAILJS_TEMPLATE_ID, VITE_EMAILJS_PUBLIC_KEY
 * With neither set, the form opens the visitor's mail client instead.
 */
const env = import.meta.env
const isSet = (v) => typeof v === 'string' && v.trim() !== '' && !v.startsWith('your_')

export const provider = isSet(env.VITE_FORMSPREE_ID)
  ? 'formspree'
  : isSet(env.VITE_EMAILJS_SERVICE_ID) && isSet(env.VITE_EMAILJS_TEMPLATE_ID) && isSet(env.VITE_EMAILJS_PUBLIC_KEY)
    ? 'emailjs'
    : 'mailto'

export async function sendMessage({ name, email, message, company = '', opportunity = '' }, fallbackEmail) {
  if (provider === 'formspree') {
    const res = await fetch(`https://formspree.io/f/${env.VITE_FORMSPREE_ID}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name, email, company, opportunity, message }),
    })
    if (!res.ok) throw new Error('Formspree rejected the message')
    return 'sent'
  }
  if (provider === 'emailjs') {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: env.VITE_EMAILJS_SERVICE_ID,
        template_id: env.VITE_EMAILJS_TEMPLATE_ID,
        user_id: env.VITE_EMAILJS_PUBLIC_KEY,
        template_params: { from_name: name, from_email: email, reply_to: email, company, opportunity, message },
      }),
    })
    if (!res.ok) throw new Error('EmailJS rejected the message')
    return 'sent'
  }
  const subject = encodeURIComponent(`${opportunity || 'Portfolio'} enquiry from ${name}${company ? ` (${company})` : ''}`)
  const body = encodeURIComponent(`${message}\n\n— ${name} (${email})`)
  window.location.href = `mailto:${fallbackEmail}?subject=${subject}&body=${body}`
  return 'mailto'
}
