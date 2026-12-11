import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { Eye, EyeOff, ArrowLeft } from 'lucide-react'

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
  const checks = [
    { key: 'length', label: 'At least 8 characters', test: password.length >= 8 },
    { key: 'uppercase', label: 'One uppercase letter', test: /[A-Z]/.test(password) },
    { key: 'lowercase', label: 'One lowercase letter', test: /[a-z]/.test(password) },
    { key: 'number', label: 'One number', test: /[0-9]/.test(password) },
    { key: 'special', label: 'One special character', test: /[^A-Za-z0-9]/.test(password) },
  ]
  const strength = checks.filter(check => check.test).length
  const isStrongPassword = strength === checks.length

  async function handleSubmit(e) {
    e.preventDefault()
    setError(''); setMessage(''); setLoading(true)
    try {
      if (isRegister) {
        if (displayName.trim().length < 2) throw new Error('Please enter your full name.')
        if (!isStrongPassword) throw new Error('Please meet all password requirements.')
        const result = await signUp({ displayName: displayName.trim(), email: email.trim(), password })
        if (result.error) throw result.error
        if (result.data?.session) {
          setMessage('Account created successfully!')
          setTimeout(() => navigate('/app'), 1200)
        } else {
          setMessage('Registration successful. Check your email to confirm your account.')
        }
      } else {
        const result = await signIn({ email: email.trim(), password })
        if (result.error) throw result.error
        navigate('/app')
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally { setLoading(false) }
  }

  async function handleGoogleSignIn() {
    setError(''); setMessage(''); setLoading(true)
    try {
      const { error } = await signInWithGoogle()
      if (error) throw error
    } catch (err) {
      setError(err.message || 'Unable to continue with Google.')
      setLoading(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-5 py-12">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full border border-white/[.04]"/>
      <div className="pointer-events-none absolute -bottom-48 -right-40 h-[560px] w-[560px] rounded-full border border-white/[.04]"/>
      <div className="relative w-full max-w-[440px]">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-xs font-semibold text-mute hover:text-white"><ArrowLeft size={15}/> Back to DopeSindu</Link>
        <div className="mb-7 flex items-center gap-4">
          <img src="/dopesindu-mark.svg" alt="DopeSindu" className="h-16 w-16 rounded-2xl object-contain"/>
          <div><p className="font-display text-xl font-extrabold tracking-[.12em]">DOPE SINDU</p><p className="mt-1 text-[10px] uppercase tracking-[.2em] text-mute">Band workspace</p></div>
        </div>
        <section className="rounded-[1.75rem] border border-line bg-panel/95 p-7 shadow-2xl shadow-black/40 sm:p-9">
          <p className="text-[10px] font-bold uppercase tracking-[.22em] text-mute">{isRegister ? 'Create your access' : 'Member access'}</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">{isRegister ? 'Join the workspace.' : 'Welcome back.'}</h1>
          <p className="mt-2 text-sm leading-6 text-mute">{isRegister ? 'Create your DopeSindu member account.' : 'Sign in to manage songs, chords and live sessions.'}</p>
          <button type="button" onClick={handleGoogleSignIn} disabled={loading} className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl border border-line bg-ink px-4 py-3 text-sm font-semibold hover:bg-raised disabled:opacity-50">
            <svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.66 5.94c4.48-4.14 7.11-10.24 7.11-17.59Z"/><path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.95 23.95 0 0 0 0 21.56l7.98-6.19Z" transform="translate(0 4)"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.66-5.94c-2.13 1.43-4.85 2.27-8.24 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -4)"/></svg>
            Continue with Google
          </button>
          <div className="my-6 flex items-center gap-3 text-[9px] font-bold tracking-[.2em] text-mute"><span className="h-px flex-1 bg-line"/><span>OR EMAIL</span><span className="h-px flex-1 bg-line"/></div>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && <div><label className="mb-2 block text-xs font-semibold text-mute">Full name</label><input value={displayName} onChange={e=>setDisplayName(e.target.value)} required minLength={2} className="w-full rounded-xl border border-line bg-ink px-4 py-3 text-sm outline-none focus:border-white/50" placeholder="Your name"/></div>}
            <div><label className="mb-2 block text-xs font-semibold text-mute">Email address</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required className="w-full rounded-xl border border-line bg-ink px-4 py-3 text-sm outline-none focus:border-white/50" placeholder="you@example.com"/></div>
            <div><label className="mb-2 block text-xs font-semibold text-mute">Password</label><div className="relative"><input type={showPassword?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} className="w-full rounded-xl border border-line bg-ink px-4 py-3 pr-12 text-sm outline-none focus:border-white/50" placeholder="Enter your password"/><button type="button" onClick={()=>setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-mute" aria-label={showPassword?'Hide password':'Show password'}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div>
              {isRegister && <div className="mt-4"><div className="mb-2 flex justify-between text-[10px] text-mute"><span>Password strength</span><span>{isStrongPassword?'Strong':`${strength}/5`}</span></div><div className="flex gap-1.5">{checks.map(c=><span key={c.key} className={`h-1.5 flex-1 rounded-full ${c.test?'bg-white':'bg-raised'}`}/>)}</div><div className="mt-3 grid grid-cols-2 gap-2">{checks.map(c=><span key={c.key} className={`text-[10px] ${c.test?'text-white':'text-mute'}`}>{c.test?'✓':'○'} {c.label}</span>)}</div></div>}
            </div>
            {error && <p className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">{error}</p>}
            {message && <p className="rounded-xl border border-white/15 bg-white/5 p-3 text-xs text-white">{message}</p>}
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-white px-4 py-3.5 text-sm font-bold text-[#10131a] hover:bg-white/85 disabled:opacity-50">{loading?'Please wait…':isRegister?'Create account':'Sign in to workspace'}</button>
          </form>
          <p className="mt-6 text-center text-xs text-mute">{isRegister?'Already have an account?':"Don't have an account?"} <Link to={isRegister?'/login':'/register'} className="font-bold text-white underline underline-offset-4">{isRegister?'Sign in':'Register'}</Link></p>
        </section>
        <p className="mt-6 text-center text-[9px] uppercase tracking-[.18em] text-mute/60">DopeSindu · Music management</p>
      </div>
    </main>
  )
}
