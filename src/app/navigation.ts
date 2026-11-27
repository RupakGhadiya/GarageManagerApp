import { useCallback } from 'react'
import { useLocation, useNavigate, type Location } from 'react-router-dom'
import { dismissTopSheet } from '@/components/layout/sheetStack'

/** Routes that show the bottom tab bar. */
export const TAB_ROOTS = ['/', '/jobs', '/customers', '/store', '/more']

/** Router state used for sheets: the page that stays visible behind the sheet. */
export interface SheetState {
  background?: Location
}

/** Go back if there is in-app history, otherwise go to `fallback`. */
export function useBack(fallback: string) {
  const navigate = useNavigate()
  const location = useLocation()
  return useCallback(() => {
    if (location.key !== 'default' && window.history.length > 1) navigate(-1)
    else navigate(fallback, { replace: true })
  }, [navigate, location.key, fallback])
}

/** Open a route as a bottom sheet over the current page. */
export function useOpenSheet() {
  const navigate = useNavigate()
  const location = useLocation()
  return useCallback(
    (to: string, opts?: { replace?: boolean }) => {
      const bg = (location.state as SheetState | null)?.background ?? location
      navigate(to, { state: { background: bg } satisfies SheetState, replace: opts?.replace })
    },
    [navigate, location],
  )
}

/** Sheet state to pass to <Link state=…> so the link opens as a sheet. */
export function useSheetLinkState(): SheetState {
  const location = useLocation()
  return { background: (location.state as SheetState | null)?.background ?? location }
}

/** Close a sheet without animation (used by the sheet itself after it has animated out). */
export function useCloseSheetNow(fallback: string) {
  const navigate = useNavigate()
  const location = useLocation()
  return useCallback(() => {
    if ((location.state as SheetState | null)?.background) navigate(-1)
    else navigate(fallback, { replace: true })
  }, [navigate, location.state, fallback])
}

/** Close a sheet: slide it down, then go back to the page behind it (or to `fallback` when opened directly). */
export function useCloseSheet(fallback: string) {
  const closeNow = useCloseSheetNow(fallback)
  return useCallback(() => dismissTopSheet(closeNow), [closeNow])
}

/**
 * Run `fn` once a navigation started in the same tick has committed. Used when
 * deleting the record a page shows: leave the page first, then delete, so the
 * page doesn't redirect somewhere else on its own.
 */
export const afterNavigation = (fn: () => void): void => {
  setTimeout(fn, 0)
}
