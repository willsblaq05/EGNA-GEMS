import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import Container from '../components/common/Container'
import SectionHeading from '../components/common/SectionHeading'
import Button from '../components/common/Button'
import usePageTitle from '../hooks/usePageTitle'

/**
 * Route-level error boundary (`errorElement` on the root route).
 *
 * React Router renders this instead of a blank white screen when a
 * page throws while rendering or while loading data.
 *
 * Two cases are handled differently on purpose:
 *   - an HTTP response we recognise (404, 500...) → user-facing message
 *   - anything else → generic message, with the raw error logged to
 *     the console for developers (logging a caught error is correct
 *     practice; *causing* unexplained console errors is not)
 */
export default function RouteError() {
  const error = useRouteError()

  const is404 = isRouteErrorResponse(error) && error.status === 404

  // Hook runs BEFORE any early return — React requires hooks to be
  // called unconditionally, in the same order every render.
  usePageTitle(is404 ? 'Page not found' : 'Error')

  if (is404) {
    return <NotFoundMessage />
  }

  console.error('Route error:', error)

  return (
    <Container className="flex flex-col items-center py-24 text-center">
      <SectionHeading
        as="h1"
        eyebrow="Something went wrong"
        title="We couldn't load this page"
        description="An unexpected error occurred. Please try again — if it keeps happening, get in touch."
      />
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Button onClick={() => window.location.reload()}>Reload page</Button>
        <Button to="/" variant="secondary">
          Back to home
        </Button>
      </div>
    </Container>
  )
}

function NotFoundMessage() {
  return (
    <Container className="flex flex-col items-center py-24 text-center">
      <SectionHeading
        as="h1"
        eyebrow="404"
        title="Page not found"
        description="The page you're looking for doesn't exist or has moved."
      />
      <div className="mt-8">
        <Button to="/">Back to home</Button>
      </div>
    </Container>
  )
}
