import { Link } from 'react-router-dom'
import { Clock, AudioLines } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

export default function Pending() {
  const { profile, signOut } = useAuth()

  async function handleLogout() {
    await signOut()
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-5">
      <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-8 text-center">
        <AudioLines size={38} className="mx-auto text-stage" />

        <Clock size={48} className="mx-auto mt-8 text-stage" />

        <h1 className="mt-5 font-display text-2xl font-bold">
          Waiting for approval
        </h1>

        <p className="mt-3 text-sm leading-6 text-mute">
          Welcome to Vibes, {profile?.display_name || 'member'}!
          Your registration was successful. An administrator
          needs to approve your account before you can access
          the band workspace.
        </p>

        <button
          onClick={handleLogout}
          className="mt-8 rounded-xl border border-line px-6 py-3 text-sm hover:border-stage"
        >
          Sign out
        </button>

        <Link to="/" className="mt-5 block text-sm text-stage">
          Back to homepage
        </Link>
      </div>
    </div>
  )
}