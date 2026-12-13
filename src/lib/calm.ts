import { useSyncExternalStore } from 'react'

let calm = false
const listeners = new Set<() => void>()

export function setCalm(next: boolean) {
  if (calm === next) return
  calm = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useCalm() {
  return useSyncExternalStore(
    subscribe,
    () => calm,
    () => false
  )
}
