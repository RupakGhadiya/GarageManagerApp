/**
 * Open bottom sheets, newest last. Lets any code close the top sheet with its
 * slide-down animation before navigating or changing state.
 */
type Dismiss = (after: () => void) => void
const stack: Dismiss[] = []

export const pushSheet = (d: Dismiss) => {
  stack.push(d)
  return () => {
    const i = stack.lastIndexOf(d)
    if (i >= 0) stack.splice(i, 1)
  }
}

/** Animate the top sheet out, then run `after`. Runs `after` at once if no sheet is open. */
export const dismissTopSheet = (after: () => void) => {
  const top = stack[stack.length - 1]
  if (top) top(after)
  else after()
}

export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
