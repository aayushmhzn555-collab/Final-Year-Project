
import { useState } from 'react'
import ReconditionedDetail from './pages/ReconditionedDetail'
import ReconditionedList from './pages/ReconditionedList'
import { useHashRoute } from './useHashRoute'

function App() {
  const route = useHashRoute()
  const [isLogin, setIsLogin] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(localStorage.getItem('token'))
  )

  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: ''
  })

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage('')
    setLoading(true)

    const endpoint = isLogin ? 'login' : 'register'

    const requestData = isLogin
      ? { email: formData.email, password: formData.password }
      : formData

    try {
      const response = await fetch(
        `http://localhost:5000/api/auth/${endpoint}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestData)
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Something went wrong')
      }

      if (isLogin) {
        localStorage.setItem('token', data.token)
        setIsAuthenticated(true)
      } else {
        setMessage('Account created successfully! You can now log in.')
        setFormData({
          full_name: '',
          email: '',
          phone: '',
          password: ''
        })
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    setIsAuthenticated(false)
    setIsLogin(true)
    setMessage('')
  }

  const inputStyle =
    'w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-800 outline-none transition focus:border-orange-600 focus:ring-2 focus:ring-orange-100'

  // "reconditioned/3" -> page "reconditioned", bikeId "3"
  const [page, bikeId] = route.split('/')

  if (isAuthenticated) {
    return (
      <main className="min-h-screen bg-gray-100">
        <header className="flex items-center justify-between bg-gray-950 px-6 py-5 text-white shadow-lg md:px-12">
          <h1 className="text-xl font-bold tracking-wide">
            <a href="#/">MOTORCYCLE SHOWROOM</a>
          </h1>
          <button
            onClick={handleLogout}
            className="rounded-lg bg-orange-600 px-5 py-2 font-semibold transition hover:bg-orange-700"
          >
            Logout
          </button>
        </header>

        {page === 'reconditioned' && !bikeId && <ReconditionedList />}
        {page === 'reconditioned' && bikeId && (
          <ReconditionedDetail key={bikeId} id={bikeId} />
        )}

        {page !== 'reconditioned' && (
        <div className="mx-auto max-w-6xl px-6 py-12">
          <section className="mb-10 rounded-2xl bg-gray-900 p-8 text-white md:p-12">
            <p className="mb-3 font-semibold uppercase tracking-widest text-orange-400">
              Customer Dashboard
            </p>
            <h2 className="mb-4 text-3xl font-bold md:text-4xl">
              Welcome to Your Dashboard
            </h2>
            <p className="max-w-xl text-gray-300">
              Explore motorcycles and make better purchasing decisions.
            </p>
          </section>

          <h2 className="mb-6 text-2xl font-bold text-gray-900">
            Explore Our Services
          </h2>

          <section className="grid gap-6 sm:grid-cols-2">
            {[
              {
                title: 'New Royal Enfield Bikes',
                description: 'Explore our collection of new Royal Enfield motorcycles.'
              },
              {
                title: 'Reconditioned Motorcycles',
                description: 'Browse second-hand motorcycles of different brands.',
                href: '#/reconditioned'
              },
              {
                title: 'Motorcycle Valuation',
                description: 'Get an estimated value for a used motorcycle.'
              },
              {
                title: 'My Profile',
                description: 'View and manage your account information.'
              }
            ].map((item) => (
              <a
                key={item.title}
                href={item.href}
                className="block rounded-xl border border-gray-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <h3 className="mb-3 text-xl font-bold text-gray-900">
                  {item.title}
                </h3>
                <p className="leading-relaxed text-gray-600">
                  {item.description}
                </p>
                <p className="mt-4 text-sm font-semibold text-orange-700">
                  {item.href ? 'Browse motorcycles →' : 'Coming soon'}
                </p>
              </a>
            ))}
          </section>
        </div>
        )}
      </main>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-950 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl md:grid-cols-2">
        <section className="flex flex-col justify-center bg-gray-900 p-8 text-white md:p-12">
          <p className="mb-6 font-semibold uppercase tracking-widest text-orange-400">
            Motorcycle Showroom
          </p>

          <h1 className="mb-6 text-3xl font-bold leading-tight md:text-4xl">
            Find Your Next Ride.
          </h1>

          <p className="leading-relaxed text-gray-300">
            Explore new Royal Enfield motorcycles, inspected reconditioned
            bikes, and smarter purchasing decisions.
          </p>

          <div className="mt-10 h-1 w-20 rounded bg-orange-500"></div>

          <p className="mt-5 text-sm text-gray-400">
            Your motorcycle buying journey starts here.
          </p>
        </section>

        <section className="p-8 md:p-12">
          <h2 className="mb-2 text-2xl font-bold text-gray-900">
            {isLogin ? 'Welcome Back' : 'Create Your Account'}
          </h2>

          <p className="mb-8 text-sm text-gray-500">
            {isLogin
              ? 'Sign in to access your account.'
              : 'Register to explore our motorcycle services.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Full Name
                  </label>
                  <input
                    className={inputStyle}
                    type="text"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Phone
                  </label>
                  <input
                    className={inputStyle}
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter your phone number"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Email
              </label>
              <input
                className={inputStyle}
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Password
              </label>
              <input
                className={inputStyle}
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                minLength={8}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-orange-600 py-3 font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : isLogin
                  ? 'Login'
                  : 'Create Account'}
            </button>
          </form>

          {message && (
            <p className="mt-5 rounded-lg bg-orange-50 p-3 text-sm text-orange-800">
              {message}
            </p>
          )}

          <p className="mt-7 text-center text-sm text-gray-600">
            {isLogin
              ? "Don't have an account?"
              : 'Already have an account?'}
            <button
              type="button"
              className="ml-2 font-bold text-orange-600 hover:text-orange-700"
              onClick={() => {
                setIsLogin(!isLogin)
                setMessage('')
                setFormData({
                  full_name: '',
                  email: '',
                  phone: '',
                  password: ''
                })
              }}
            >
              {isLogin ? 'Register' : 'Login'}
            </button>
          </p>
        </section>
      </div>
    </main>
  )
}

export default App
