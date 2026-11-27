import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigationType, type Location } from 'react-router-dom'
import { TAB_ROOTS } from './navigation'


type Anim = '' | 'page--fade' | 'page--forward' | 'page--back'

const pick = (from: string, to: string, nav: string): Anim => {
  if (TAB_ROOTS.includes(from) && TAB_ROOTS.includes(to)) return 'page--fade'
  if (nav === 'POP') return 'page--back'
  if (nav === 'REPLACE') return 'page--fade'
  return 'page--forward'
}

/** Keeps scroll position per history entry so going back returns to where you were. */
const scrollPositions = new Map<string, number>()

/**
 * Animates the page in when the (base) route changes: forward pushes slide in
 * from the right, back slides in from the left, tab switches fade.
 * Sheets opening over a page don't change the base location, so the page stays put.
 */
export function PageTransition({ location, children }: { location: Location; children: ReactNode }) {
  const nav = useNavigationType()
  const [state, setState] = useState<{ path: string; anim: Anim }>({ path: location.pathname, anim: '' })
  if (state.path !== location.pathname) setState({ path: location.pathname, anim: pick(state.path, location.pathname, nav) })

  // Scroll: restore on back, top on new pages. Save as the user scrolls.
  const key = location.key
  const keyRef = useRef(key)
  useLayoutEffect(() => {
    keyRef.current = key
    window.scrollTo(0, nav === 'POP' ? (scrollPositions.get(key) ?? 0) : 0)
  }, [key, nav])
  useLayoutEffect(() => {
    const onScroll = () => scrollPositions.set(keyRef.current, window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div key={location.pathname} className={'page ' + state.anim}>
      {children}
    </div>
  )
}
