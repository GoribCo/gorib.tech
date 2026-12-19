const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Fades an element in while it rises a little. Very short, and never from invisible: a click must feel immediate. For content that is replaced without a new element; new elements use the class `rise`. */
export function riseIn(el: Element | null | undefined) {
  if (!el || calm()) return
  el.animate([{ opacity: 0.4, translate: '0 0.25rem' }, { opacity: 1, translate: '0 0' }], { duration: 120, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
}

/** Runs a change of the whole page (the theme) as a cross-fade, where the browser can. `change` must update the page at once. */
export function crossFade(change: () => void) {
  if (calm() || !document.startViewTransition) return change()
  document.startViewTransition(change)
}
