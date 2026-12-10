/**
 * Performance tier detection — decides how much 3D each scene renders.
 *  high   → full scenes, post-processing, shadows, particles
 *  medium → full geometry, lighter effects, no depth of field
 *  low    → simplified geometry, no post-processing, no background machinery
 * Reduced motion → scenes render statically (frameloop "demand").
 */
function gpuRenderer() {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    if (!gl) return { webgl: false, name: '' }
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ''
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return { webgl: true, name: String(name) }
  } catch {
    return { webgl: false, name: '' }
  }
}

let cached
export function detectPerf() {
  if (cached) return cached
  const mq = (q) => window.matchMedia(q).matches
  const reduced = mq('(prefers-reduced-motion: reduce)')
  const mobile = mq('(max-width: 767px)') || mq('(pointer: coarse)')
  const tablet = !mobile && mq('(max-width: 1100px)')
  const mem = navigator.deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency ?? 8
  const { webgl, name } = gpuRenderer()
  const weakGpu = /swiftshader|llvmpipe|software|mali-4|mali-t|adreno \(tm\) [2-5]|powervr|intel\(r\) hd graphics [2-5]/i.test(name)
  // integrated laptop GPUs (Intel UHD / Iris / HD, not Arc) → medium
  const integrated = /intel/i.test(name) && !/arc/i.test(name)
  const forced = new URLSearchParams(location.search).get('perf') // ?perf=low|medium|high for testing

  let tier = 'high'
  if (mobile || weakGpu || mem <= 4 || cores <= 4) tier = 'low'
  else if (tablet || integrated || mem <= 6) tier = 'medium'
  if (['low', 'medium', 'high'].includes(forced)) tier = forced

  cached = {
    tier,
    reduced,
    webgl,
    mobile,
    dpr: tier === 'high' ? [1, 1.5] : tier === 'medium' ? [1, 1] : [0.75, 1],
    postfx: tier !== 'low' && !reduced,
    gpu: name,
  }
  return cached
}
