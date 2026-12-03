import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Generic async-data hook.
 *
 * Every service function returns a Promise, so every page needs the
 * same three states: loading, error and data. Writing that machinery
 * once here keeps pages declarative instead of carrying
 * fetch / try / catch / setState boilerplate.
 *
 * Phase 7: nothing in the UI changes — only the service bodies do.
 *
 * @param {() => Promise<any>} asyncFn  e.g. () => searchProducts({...})
 * @returns {{ data: any, loading: boolean, error: Error|null, reload: () => void }}
 *
 * Usage:
 *   const { data, loading, error, reload } = useAsync(() => getProducts())
 *
 * ── Why there is no `deps` parameter ──────────────────────────────
 * Filtering, searching and sorting all run client-side over the array
 * we already hold, so changing a filter does not need a refetch — it
 * needs a useMemo (see Task 7). Adding `deps` would invite callers to
 * refetch on every keystroke, which is both slower and harder to
 * reason about. `reload()` covers the case that genuinely needs a
 * re-fetch: retrying after an error.
 */
export default function useAsync(asyncFn) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState({ data: null, loading: true, error: null })

  /**
   * Hold the latest function in a ref so inline arrows
   * (`useAsync(() => getProducts())`) do not re-trigger the effect —
   * an inline function is a new object on every render.
   *
   * This effect is declared BEFORE the fetch effect, so it runs first
   * and the fetch always sees a fresh function.
   */
  const fnRef = useRef(asyncFn)
  useEffect(() => {
    fnRef.current = asyncFn
  })

  useEffect(() => {
    // Ignore results that arrive after unmount or after a newer run.
    let active = true

    // Note: no synchronous setState here. The promise callbacks below
    // resolve later, so they never cause a cascading render.
    Promise.resolve()
      .then(() => fnRef.current())
      .then((data) => {
        if (active) setState({ data, loading: false, error: null })
      })
      .catch((error) => {
        if (active) setState({ data: null, loading: false, error })
      })

    return () => {
      active = false
    }
  }, [version])

  /**
   * Re-run the fetch. Wired to "Try again" buttons.
   * Setting loading here is safe: this runs in an event handler,
   * not inside an effect.
   */
  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true, error: null }))
    setVersion((value) => value + 1)
  }, [])

  return { ...state, reload }
}
