import { useState } from 'react'
import SiteHeader from './components/SiteHeader'
import Login from './pages/Login'
import ReconditionedDetail from './pages/ReconditionedDetail'
import ReconditionedList from './pages/ReconditionedList'
import WorkshopArea from './pages/workshop/WorkshopArea'
import { getUser } from './session'
import { useHashRoute } from './useHashRoute'

function App() {
  const route = useHashRoute()
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(localStorage.getItem('token'))
  )

  const handleLogin = (token) => {
    localStorage.setItem('token', token)
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    window.location.hash = ''
    setIsAuthenticated(false)
  }

  if (!isAuthenticated) return <Login onLogin={handleLogin} />

  // "reconditioned/3" -> page "reconditioned", bikeId "3"
  const [page, bikeId] = route.split('/')
  const role = getUser()?.role
  const isStaff = role === 'Mechanic' || role === 'Admin'

  // Mechanics and Admins start in the workshop, buyers in the marketplace
  if (isStaff && page !== 'reconditioned') {
    return <WorkshopArea role={role} bikeId={bikeId} onLogout={handleLogout} />
  }

  return (
    <main className="min-h-screen bg-shop">
      <SiteHeader isStaff={isStaff} onLogout={handleLogout} />
      {page === 'reconditioned' && bikeId ? (
        <ReconditionedDetail key={bikeId} id={bikeId} />
      ) : (
        <ReconditionedList />
      )}
    </main>
  )
}

export default App
