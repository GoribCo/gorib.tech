'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'

// Parts a reader marked as read: "{topic}/{slug}" keys in localStorage, on this device only (see the Privacy page).
// One key per post, whatever the language, so a post counts as read in every series it belongs to.
const KEY = 'read'
const EVENT = 'read-change'

const subscribe = (fn: () => void) => {
  addEventListener('storage', fn) // other tabs
  addEventListener(EVENT, fn)
  return () => { removeEventListener('storage', fn); removeEventListener(EVENT, fn) }
}
const snapshot = () => { try { return localStorage.getItem(KEY) ?? '[]' } catch { return '[]' } }

/** Keys read so far, and a toggle. Empty on the server and before the first client render. */
export function useRead() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => '[]')
  const read = useMemo(() => { try { return new Set<string>(JSON.parse(raw)) } catch { return new Set<string>() } }, [raw])
  const toggle = useCallback((key: string) => {
    const next = new Set(read)
    if (!next.delete(key)) next.add(key)
    try { localStorage.setItem(KEY, JSON.stringify([...next])) } catch {}
    dispatchEvent(new Event(EVENT))
  }, [read])
  return { read, toggle }
}
