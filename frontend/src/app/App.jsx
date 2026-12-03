import { RouterProvider } from 'react-router-dom'
import { router } from './router.jsx'

/**
 * Application root.
 *
 * Deliberately contains no page markup and no state — it only hands
 * control to the router. Everything else lives in router.jsx, the
 * layout components, or a feature folder.
 */
export default function App() {
  return <RouterProvider router={router} />
}
