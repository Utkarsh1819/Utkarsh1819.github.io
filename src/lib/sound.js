/**
 * Optional machine-room sound — OFF by default. Howler and the (tiny) audio files are only
 * fetched after the visitor turns sound on with the navbar speaker toggle.
 */
let howls = null
let loading = null
let enabled = false
const subs = new Set()

async function load() {
  if (howls) return howls
  loading ??= import('howler').then(({ Howl }) => {
    howls = {
      hum: new Howl({ src: ['/audio/hum.mp3'], loop: true, volume: 0 }),
      click: new Howl({ src: ['/audio/click.mp3'], volume: 0.35 }),
      clunk: new Howl({ src: ['/audio/clunk.mp3'], volume: 0.55 }),
    }
    return howls
  })
  return loading
}

export const soundEnabled = () => enabled
export function onSound(fn) {
  subs.add(fn)
  return () => subs.delete(fn)
}

export async function setSound(on) {
  enabled = on // not persisted: every visit starts silent
  subs.forEach((fn) => fn(on))
  if (!on) {
    howls?.hum.fade(howls.hum.volume(), 0, 300)
    setTimeout(() => !enabled && howls?.hum.pause(), 320)
    return
  }
  const h = await load()
  if (!enabled) return
  if (!h.hum.playing()) h.hum.play()
  h.hum.fade(0, 0.18, 600)
}

let lastClick = 0
export function play(name) {
  if (!enabled || !howls) return
  if (name === 'click') {
    const now = performance.now()
    if (now - lastClick < 70) return
    lastClick = now
  }
  howls[name]?.play()
}

/** Global hover clicks / press clunks for anything clickable (one delegated listener each). */
export function bindUiSounds() {
  const sel = 'a, button, [role="button"], [role="radio"]'
  let lastEl = null
  const over = (e) => {
    const t = e.target.closest?.(sel)
    if (t && t !== lastEl) play('click')
    lastEl = t
  }
  const down = (e) => e.target.closest?.(sel) && play('clunk')
  window.addEventListener('pointerover', over, { passive: true })
  window.addEventListener('pointerdown', down, { passive: true })
  return () => {
    window.removeEventListener('pointerover', over)
    window.removeEventListener('pointerdown', down)
  }
}
