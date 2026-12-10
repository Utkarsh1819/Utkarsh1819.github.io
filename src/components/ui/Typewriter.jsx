import { useEffect, useState } from 'react'

/** Cycles through `words`, typing and deleting each one. Static with reduced motion. */
export default function Typewriter({ words, typeMs = 70, deleteMs = 35, holdMs = 1600 }) {
  const [i, setI] = useState(0)
  const [text, setText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    if (reduced) {
      const id = setInterval(() => setI((n) => (n + 1) % words.length), 3500)
      return () => clearInterval(id)
    }
    const word = words[i]
    let t
    if (!deleting && text === word) t = setTimeout(() => setDeleting(true), holdMs)
    else if (deleting && text === '') {
      setDeleting(false)
      setI((n) => (n + 1) % words.length)
    } else
      t = setTimeout(
        () => setText(deleting ? word.slice(0, text.length - 1) : word.slice(0, text.length + 1)),
        deleting ? deleteMs : typeMs,
      )
    return () => clearTimeout(t)
  }, [text, deleting, i, words, reduced, typeMs, deleteMs, holdMs])

  return (
    <span>
      <span className="sr-only">{words.join(', ')}</span>
      <span aria-hidden="true">
        {reduced ? words[i] : text}
        <span className="caret ml-0.5 inline-block h-[0.9em] w-[0.5ch] translate-y-[0.1em] bg-accent" />
      </span>
    </span>
  )
}
