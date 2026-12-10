import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  NoiseEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing'
import { setStageStatus } from '../../lib/stageStore'
import { ShimmerEffect } from './ShimmerEffect'
import { fxState, liveSlots } from './slotRuntime'

const box = new THREE.Box3()
const roomClear = new THREE.Color()
const panel = new THREE.Color()
function readPanel() {
  panel.set(getComputedStyle(document.documentElement).getPropertyValue('--panel').trim() || '#15181d')
}
const v = new THREE.Vector3()

/**
 * Takes over rendering (useFrame priority 1):
 *  1. the machine room (default scene) — through bloom / heat shimmer / vignette / grain when enabled
 *  2. every on-screen slot, scissored over its DOM element with its own camera
 */
export default function Renderer({ postfx }) {
  const { gl, scene, camera, size } = useThree()
  const first = useRef(true)

  const fx = useMemo(() => {
    if (!postfx) return null
    const composer = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: 0 })
    composer.addPass(new RenderPass(scene, camera))
    const shimmer = new ShimmerEffect()
    const bloom = new BloomEffect({ mipmapBlur: true, intensity: 0.85, luminanceThreshold: 0.92, luminanceSmoothing: 0.2, radius: 0.7 })
    const noise = new NoiseEffect({ premultiply: true })
    noise.blendMode.opacity.value = 0.05
    composer.addPass(
      new EffectPass(
        camera,
        shimmer,
        bloom,
        new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
        new VignetteEffect({ offset: 0.3, darkness: 0.62 }),
        noise,
      ),
    )
    return { composer, shimmer }
  }, [postfx, gl, scene, camera])

  useEffect(() => {
    // tone mapping is done by the effect pass when post-processing is on
    gl.toneMapping = fx ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping
    return () => fx?.composer.dispose()
  }, [fx, gl])
  useEffect(() => fx?.composer.setSize(size.width, size.height), [fx, size])
  useEffect(() => {
    readPanel()
    const mo = new MutationObserver(readPanel)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])

  useFrame((state, delta) => {
    const W = state.size.width
    const H = state.size.height

    // 1 — machine room
    if (fx) {
      const sh = fxState.shimmer
      const u = fx.shimmer.uniforms
      u.get('uTime').value = state.clock.elapsedTime
      u.get('uStrength').value = sh.strength
      if (sh.box && sh.strength > 0.01) {
        box.copy(sh.box)
        let x0 = 1, y0 = 1, x1 = 0, y1 = 0
        for (let i = 0; i < 8; i++) {
          v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera)
          const sx = v.x * 0.5 + 0.5
          const sy = v.y * 0.5 + 0.5
          x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy)
        }
        u.get('uRect').value.set(x0, y0, x1 - x0, y1 - y0)
      }
      fx.composer.render(delta)
    } else {
      gl.render(scene, camera)
    }

    // 2 — slots (transparent windows in the page)
    if (liveSlots.size) {
      const tm = gl.toneMapping
      gl.toneMapping = THREE.ACESFilmicToneMapping
      gl.autoClear = false
      gl.getClearColor(roomClear)
      const roomAlpha = gl.getClearAlpha()
      for (const s of liveSlots) {
        const r = s.track.getBoundingClientRect()
        s.rect = r
        s.visible = s.shown && r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W
        if (!s.visible) continue
        const cam = s.camera
        if (cam.isOrthographicCamera) {
          if (!s.manual && (cam.right !== r.width / 2 || cam.top !== r.height / 2)) {
            cam.left = -r.width / 2
            cam.right = r.width / 2
            cam.top = r.height / 2
            cam.bottom = -r.height / 2
            cam.updateProjectionMatrix()
          }
        } else if (Math.abs(cam.aspect - r.width / r.height) > 1e-3) {
          cam.aspect = r.width / r.height
          cam.updateProjectionMatrix()
        }
        gl.setViewport(r.left, H - r.bottom, r.width, r.height)
        gl.setScissor(r.left, H - r.bottom, r.width, r.height)
        gl.setScissorTest(true)
        if (s.backdrop) {
          gl.setClearColor(panel, 1)
          gl.clear(true, true, false)
        } else gl.clearDepth()
        gl.render(s.scene, cam)
      }
      gl.setClearColor(roomClear, roomAlpha)
      gl.setScissorTest(false)
      gl.setViewport(0, 0, W, H)
      gl.autoClear = true
      gl.toneMapping = tm
    }

    if (first.current) {
      first.current = false
      requestAnimationFrame(() => setStageStatus({ phase: 'ready' }))
    }
  }, 1)

  return null
}
