import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-stage">
        Loading Vibes...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center text-red-400">
        Unable to load your profile. Please try signing in again.
      </div>
    )
  }

  if (profile.role === 'pending') {
    return <Navigate to="/pending" replace />
  }

  if (profile.role !== 'admin' && profile.role !== 'member') {
    return <Navigate to="/login" replace />
  }

  if (adminOnly && profile.role !== 'admin') {
    return <Navigate to="/app" replace />
  }

  return children
}