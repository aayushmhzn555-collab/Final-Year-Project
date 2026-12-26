import { useEffect, useState } from 'react'
const readHash = () => window.location.hash.replace(/^#\/?/, '')
// Returns the part of the URL after "#/", for example "reconditioned/3".
// Keeping the page in the URL makes the Back button and refresh work.
export const useHashRoute = () => {
  const [route, setRoute] = useState(readHash)
  useEffect(() => {
    const handleChange = () => {
      setRoute(readHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', handleChange)
    return () => window.removeEventListener('hashchange', handleChange)
  }, [])
  return route
}
