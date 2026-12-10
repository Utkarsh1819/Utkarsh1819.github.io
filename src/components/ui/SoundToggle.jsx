import { useEffect, useState } from 'react'
import { bindUiSounds, onSound, setSound, soundEnabled } from '../../lib/sound'

/** Navbar speaker toggle. Sound is off by default; nothing audio-related loads until it's on. */
export default function SoundToggle() {
  const [on, setOn] = useState(soundEnabled)
  useEffect(() => onSound(setOn), [])
  useEffect(() => bindUiSounds(), [])
  return (
    <button
      type="button"
      onClick={() => setSound(!on)}
      aria-pressed={on}
      aria-label={on ? 'Turn machine sounds off' : 'Turn machine sounds on'}
      title={on ? 'Sound on' : 'Sound off'}
      className="switch flex h-9 w-9 items-center justify-center rounded-sm border border-line bg-panel2 text-fg hover:border-cyan hover:text-cyan"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" fillOpacity=".15" />
        {on ? (
          <>
            <path d="M16.5 8.5a5 5 0 0 1 0 7" />
            <path d="M19 6a8.5 8.5 0 0 1 0 12" />
          </>
        ) : (
          <path d="M17 9l5 6M22 9l-5 6" />
        )}
      </svg>
    </button>
  )
}
