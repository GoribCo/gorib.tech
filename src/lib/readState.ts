'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'

// Lists of posts a reader made, as "{topic}/{slug}" keys in localStorage, on this device only (see the Privacy page).
// One key per post, whatever the language, so a post counts as read in every roadmap it belongs to.
// The newest key is last.
const EVENT = 'post-list-change'

const subscribe = (fn: () => void) => {
  addEventListener('storage', fn) // other tabs
  addEventListener(EVENT, fn)
  return () => { removeEventListener('storage', fn); removeEventListener(EVENT, fn) }
}

/** Keys in a list, and a toggle. Empty on the server and before the first client render. */
function usePostSet(name: 'read' | 'saved') {
  const raw = useSyncExternalStore(subscribe, () => { try { return localStorage.getItem(name) ?? '[]' } catch { return '[]' } }, () => '[]')
  const keys = useMemo(() => { try { return new Set<string>(JSON.parse(raw)) } catch { return new Set<string>() } }, [raw])
  const toggle = useCallback((key: string) => {
    const next = new Set(keys)
    if (!next.delete(key)) next.add(key)
    try { localStorage.setItem(name, JSON.stringify([...next])) } catch {}
    dispatchEvent(new Event(EVENT))
  }, [name, keys])
  return { keys, toggle }
}

/** Parts marked as read. */
export function useRead() {
  const { keys: read, toggle } = usePostSet('read')
  return { read, toggle }
}

/** Posts saved for later. */
export function useSaved() {
  const { keys: saved, toggle } = usePostSet('saved')
  return { saved, toggle }
}
