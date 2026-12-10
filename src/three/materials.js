import * as THREE from 'three'

let shared = null
/** PBR material set shared by EVERY scene on the site (one WebGL context → one set, never re-created). */
export function getMaterials() {
  if (shared) return shared
  const flat = false
  shared = (() => {
    const std = (o) => new THREE.MeshStandardMaterial({ flatShading: flat, ...o })
    return {
      steel: std({ color: '#c9ced6', metalness: 1, roughness: 0.22 }),
      brushed: std({ color: '#9aa3ae', metalness: 0.95, roughness: 0.38 }),
      dark: std({ color: '#5b636e', metalness: 0.92, roughness: 0.48 }),
      black: std({ color: '#2a2f36', metalness: 0.9, roughness: 0.55 }),
      brass: std({ color: '#c8a464', metalness: 1, roughness: 0.3 }),
      // emissive + toneMapped:false → picked up by the bloom pass
      hot: std({ color: '#ff6b1a', emissive: '#ff5a00', emissiveIntensity: 2.2, metalness: 0.6, roughness: 0.35, toneMapped: false }),
      warm: std({ color: '#ff6b1a', emissive: '#ff4d00', emissiveIntensity: 0.4, metalness: 0.8, roughness: 0.3 }),
      cyan: std({ color: '#3fb6ff', emissive: '#3fb6ff', emissiveIntensity: 1.4, metalness: 0.2, roughness: 0.4, toneMapped: false }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#9fd8ff',
        metalness: 0,
        roughness: 0.08,
        transmission: 0,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    }
  })()
  return shared
}

export const useMaterials = () => getMaterials()
