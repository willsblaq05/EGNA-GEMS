import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Generic async-data hook.
 *
 * Every service function returns a Promise, so every page needs the
 * same three states: loading, error and data. Writing that machinery
 * once here keeps pages declarative instead of carrying
 * fetch / try / catch / setState boilerplate.
 *
 * @param {() => Promise<any>} asyncFn  e.g. () => getCategories()
 * @returns {{ data: any, loading: boolean, error: Error|null, reload: () => void }}
 *
 * Usage:
 *   const { data, loading, error, reload } = useAsync(() => getCategories())
 *
 * ── Why there is no `deps` parameter ──────────────────────────────
 * This hook is for a single async load whose inputs do not change
 * during the component's lifetime. Query-driven pages should own an
 * effect keyed by their search parameters and cancel stale requests.
 * `reload()` covers retrying after an error.
 */
export default function useAsync(asyncFn) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState({ data: null, loading: true, error: null })

  /**
   * Hold the latest function in a ref so inline arrows
   * (`useAsync(() => getCategories())`) do not re-trigger the effect —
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
