import { useState } from 'react'
import { sendAccountForm } from '../api'
import { primaryButton } from '../styles'

// One login page for the three kinds of account.
// The names must match role_name in the roles table.
const ROLES = [
  { name: 'Customer', slogan: 'Your next ride is already checked.' },
  {
    name: 'Mechanic',
    slogan: 'Check it, fix it, sign it off.',
    help: 'Mechanic accounts are set up by the showroom.'
  },
  {
    name: 'Admin',
    slogan: 'Every bike, from arrival to sale.',
    help: 'Admin accounts are set up by the showroom.'
  }
]

const fieldStyle =
  'mt-1 block h-12 w-full rounded-[10px] border border-white/30 bg-white/10 px-3.5 text-base font-normal text-white'

function Login({ onLogin }) {
  const [role, setRole] = useState(ROLES[0])
  const [isRegister, setIsRegister] = useState(false) // only customers can register
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const clearMessages = () => {
    setMessage('')
    setError('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const form = Object.fromEntries(new FormData(event.currentTarget))
    clearMessages()
    setSending(true)

    try {
      if (isRegister) {
        await sendAccountForm('register', form)
        setIsRegister(false)
        setMessage('Your account is ready. Log in to continue.')
      } else {
        // The backend checks that the account really has this role
        const result = await sendAccountForm('login', { ...form, role: role.name })
        onLogin(result.token)
        return
      }
    } catch (err) {
      setError(err.message)
    }
    setSending(false)
  }

  return (
    <main className="relative isolate grid min-h-screen grid-rows-[auto_1fr_auto] overflow-hidden bg-[#0c0f0c] px-5 font-shop text-white sm:px-14">
      <img
        src="/login-bike.jpg"
        alt=""
        className="absolute inset-0 -z-20 size-full object-cover object-[30%_50%]"
      />
      {/* Dark layers over the photo, so white text is easy to read */}
      <div className="absolute inset-0 -z-10 bg-linear-to-b from-black/50 via-black/10 to-black/70" />
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-transparent to-black/60" />

      <p className="pt-8 text-[19px] font-bold sm:pt-10">MOTORCYCLE SHOWROOM</p>

      <div className="grid items-center gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_420px]">
        <p className="hidden max-w-[10em] self-end text-[60px] leading-[1.02] font-bold lg:block">
          {role.slogan}
        </p>

        <section className="mx-auto w-full max-w-[420px] rounded-[20px] border border-white/20 bg-[#121412]/65 p-6 backdrop-blur-xl sm:p-9">
          <h1 className="text-[32px] leading-tight font-bold">
            {isRegister ? 'Create your account' : `${role.name} login`}
          </h1>

          {!isRegister && (
            <div role="group" aria-label="Who is logging in?" className="mt-4 grid grid-cols-3 rounded-[10px] bg-white/10 p-1">
              {ROLES.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  aria-pressed={item === role}
                  onClick={() => {
                    setRole(item)
                    clearMessages()
                  }}
                  className={`min-h-11 cursor-pointer rounded-[7px] font-semibold ${
                    item === role ? 'bg-white text-ink' : 'hover:bg-white/10'
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          )}

          {message && (
            <p role="status" className="mt-4 rounded-[10px] bg-emerald-950/80 px-4 py-3 font-semibold text-emerald-100">
              {message}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-4 grid gap-4">
            {isRegister && (
              <>
                <label className="font-semibold">
                  Full name
                  <input name="full_name" autoComplete="name" required className={fieldStyle} />
                </label>
                <label className="font-semibold">
                  Phone (optional)
                  <input name="phone" type="tel" autoComplete="tel" className={fieldStyle} />
                </label>
              </>
            )}
            <label className="font-semibold">
              Email
              <input name="email" type="email" autoComplete="email" required className={fieldStyle} />
            </label>
            <label className="font-semibold">
              Password{isRegister && ' (at least 8 characters)'}
              <input
                name="password"
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                minLength={8}
                required
                className={fieldStyle}
              />
            </label>

            {error && (
              <p role="alert" className="rounded-[10px] bg-red-950/80 px-4 py-3 font-semibold text-red-100">
                {error}
              </p>
            )}

            <button type="submit" disabled={sending} className={`${primaryButton} w-full rounded-[10px]`}>
              {sending ? 'Please wait...' : isRegister ? 'Create account' : 'Log in'}
            </button>
          </form>

          {role.help ? (
            <p className="mt-4 flex min-h-11 items-center">{role.help}</p>
          ) : (
            <p className="mt-4">
              {isRegister ? 'Already have an account?' : 'New here?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister)
                  clearMessages()
                }}
                className="min-h-11 cursor-pointer font-semibold text-orange-200 hover:underline"
              >
                {isRegister ? 'Log in' : 'Create an account'}
              </button>
            </p>
          )}
        </section>
      </div>

      <p className="pb-3 text-right text-xs text-white/75">
        Photo: Akshayanil919, CC BY-SA 4.0, cropped
      </p>
    </main>
  )
}

export default Login
