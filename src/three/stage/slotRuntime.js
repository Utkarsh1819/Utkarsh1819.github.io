import { createContext, useContext } from 'react'

/** Live slot entries the renderer draws each frame (scene, camera, tracked element, rect). */
export const liveSlots = new Set()

/** Inside a slot: { track, rect, visible, camera } — e.g. for OrbitControls' domElement or HTML labels. */
export const SlotContext = createContext(null)
export const useSlot = () => useContext(SlotContext)

/** Screen-space post effects requested by scenes (heat shimmer over the heat-sink bench). */
export const fxState = { shimmer: { box: null, strength: 0 } }
