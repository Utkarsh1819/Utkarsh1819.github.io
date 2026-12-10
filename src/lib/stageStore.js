import { useSyncExternalStore } from 'react'

/**
 * Bridge between page sections (plain DOM) and the single WebGL stage.
 * A section registers a "slot": a DOM element to track plus the 3D element to draw there.
 * The stage renders every slot with scissored viewports in ONE canvas / WebGL context.
 * This module must stay free of three.js so it lives in the main bundle.
 */
const slots = new Map()
let slotList = []
const slotSubs = new Set()
const emitSlots = () => {
  slotList = [...slots.values()]
  slotSubs.forEach((fn) => fn())
}

export function upsertSlot(id, data) {
  slots.set(id, { id, ...data })
  emitSlots()
}
export function removeSlot(id) {
  if (slots.delete(id)) emitSlots()
}
export function useSlots() {
  return useSyncExternalStore(
    (fn) => (slotSubs.add(fn), () => slotSubs.delete(fn)),
    () => slotList,
    () => slotList,
  )
}

/** status: idle → loading → ready (first frame drawn) | off (no WebGL / reduced motion) | failed */
let status = { phase: 'idle', tier: null }
const statusSubs = new Set()
export function setStageStatus(patch) {
  status = { ...status, ...patch }
  statusSubs.forEach((fn) => fn())
}
export const getStageStatus = () => status
export function useStageStatus() {
  return useSyncExternalStore(
    (fn) => (statusSubs.add(fn), () => statusSubs.delete(fn)),
    () => status,
    () => status,
  )
}

/** Ask the stage to load now (first interaction, a 3D control was used, …). */
const wantSubs = new Set()
export function requestStage() {
  wantSubs.forEach((fn) => fn())
}
export const onStageRequest = (fn) => (wantSubs.add(fn), () => wantSubs.delete(fn))
