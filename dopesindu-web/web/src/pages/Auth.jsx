import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { AudioLines, Eye, EyeOff } from 'lucide-react'

export default function Auth({ mode = 'login' }) {
  const isRegister = mode === 'register'
  const navigate = useNavigate()
  const { signUp, signIn, signInWithGoogle } = useAuth()

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [passwordChecks, setPasswordChecks] = useState({
  length: false,
  uppercase: false,
  lowercase: false,
  number: false,
  special: false,
})
const checks = [
  { key: 'length', label: 'At least 8 characters', test: password.length >= 8 },
  { key: 'uppercase', label: 'One uppercase letter (A-Z)', test: /[A-Z]/.test(password) },
  { key: 'lowercase', label: 'One lowercase letter (a-z)', test: /[a-z]/.test(password) },
  { key: 'number', label: 'One number (0-9)', test: /[0-9]/.test(password) },
  { key: 'special', label: 'One special character (!@#$%)', test: /[^A-Za-z0-9]/.test(password) },
]

const strength = checks.filter((check) => check.test).length
const isStrongPassword = strength === checks.length

 async function handleSubmit(e) {
  e.preventDefault()
  setError('')
  setMessage('')
  setLoading(true)

  try {
    if (isRegister) {
      if (displayName.trim().length < 2) {
        throw new Error('Please enter your full name.')
      }

      if (!isStrongPassword) {
        throw new Error('Please meet all password requirements.')
      }

      const result = await signUp({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
      })

      if (result.error) {
        throw result.error
      }

      if (result.data?.session) {
        setMessage('Account created successfully!')
        setTimeout(() => navigate('/app'), 1500)
      } else {
        setMessage(
          'Registration successful! Please check your email and confirm your account before logging in.'
        )
      }
    } else {
      const result = await signIn({
        email: email.trim(),
        password,
      })

      if (result.error) {
        throw result.error
      }

      navigate('/app')
    }
  } catch (err) {
    setError(err.message || 'Something went wrong.')
  } finally {
    setLoading(false)
  }
}

  async function handleGoogleSignIn() {
    setError('')
    setMessage('')
    setLoading(true)
    try {
      const { error } = await signInWithGoogle()
      if (error) throw error
    } catch (err) {
      setError(err.message || 'Unable to continue with Google.')
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-5 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-10 flex items-center justify-center gap-2 font-display text-2xl font-bold">
          <AudioLines className="text-stage" size={30} />
          VIBES
        </Link>

        <div className="rounded-2xl border border-line bg-panel p-7 sm:p-9">
          <h1 className="font-display text-3xl font-bold">
            {isRegister ? 'Join the band' : 'Welcome back'}
          </h1>

          <p className="mt-2 text-sm text-mute">
            {isRegister
              ? 'Create your Vibes Band Manager account.'
              : 'Sign in to your band workspace.'}
          </p>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-line bg-ink px-4 py-3 font-semibold text-white transition hover:bg-raised disabled:opacity-50"
          >
            <svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.66 5.94c4.48-4.14 7.11-10.24 7.11-17.59Z"/>
              <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.95 23.95 0 0 0 0 21.56l7.98-6.19Z" transform="translate(0 4)"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.66-5.94c-2.13 1.43-4.85 2.27-8.24 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -4)"/>
            </svg>
            Continue with Google
          </button>
          <div className="my-6 flex items-center gap-3 text-xs text-mute"><span className="h-px flex-1 bg-line" />OR CONTINUE WITH EMAIL<span className="h-px flex-1 bg-line" /></div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {isRegister && (
              <div>
                <label className="mb-2 block text-sm">Full name</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  minLength={2}
                  className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-stage"
                  placeholder="Your name"
                />
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm">Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-stage"
                placeholder="you@example.com"
              />
            </div>

           <div>
  <label className="mb-2 block text-sm">Password</label>

  <div className="relative">
    <input
      type={showPassword ? 'text' : 'password'}
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      required
      minLength={8}
      className="w-full rounded-xl border border-line bg-ink px-4 py-3 pr-12 outline-none focus:border-stage"
      placeholder="Create a strong password"
    />

    <button
      type="button"
      onClick={() => setShowPassword(!showPassword)}
      className="absolute right-4 top-1/2 -translate-y-1/2 text-mute"
      aria-label={showPassword ? 'Hide password' : 'Show password'}
    >
      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
    </button>
  </div>

  {isRegister && (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs text-mute">Password strength</span>
        <span className={`text-xs font-semibold ${
          isStrongPassword ? 'text-green-400' : 'text-mute'
        }`}>
          {isStrongPassword ? 'Strong' : `${strength}/5 requirements`}
        </span>
      </div>

      <div className="flex gap-1.5">
        {checks.map((check, index) => (
          <div
            key={check.key}
            className={`h-2 flex-1 rounded-full transition-all duration-300 ${
              check.test
                ? 'bg-green-500'
                : 'bg-raised'
            }`}
          />
        ))}
      </div>

      <div className="mt-4 space-y-2">
        {checks.map((check) => (
          <div key={check.key} className="flex items-center gap-2 text-xs">
            <span className={check.test ? 'text-green-400' : 'text-mute'}>
              {check.test ? '✓' : '○'}
            </span>
            <span className={check.test ? 'text-green-400' : 'text-mute'}>
              {check.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  )}
</div>

            {error && (
              <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </p>
            )}

            {message && (
              <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-400">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-stage px-4 py-3 font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : isRegister
                  ? 'Create account'
                  : 'Sign in'}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-mute">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link
              to={isRegister ? '/login' : '/register'}
              className="font-semibold text-stage hover:underline"
            >
              {isRegister ? 'Sign in' : 'Register'}
            </Link>
          </p>

          <Link
            to="/"
            className="mt-6 block text-center text-sm text-mute hover:text-white"
          >
            Back to homepage
          </Link>
        </div>
      </div>
    </div>
  )
}