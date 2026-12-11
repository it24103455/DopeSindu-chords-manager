import { NavLink, Outlet, Link } from 'react-router-dom'
import { Music, ListMusic, Radio, Users, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

const items = [
  { to: '/app/songs', label: 'Songs', icon: Music },
  { to: '/app/ai-chords', label: 'AI Chords', icon: Sparkles },
  { to: '/app/setlists', label: 'Setlists', icon: ListMusic },
  { to: '/app/live', label: 'Live', icon: Radio },
  { to: '/app/band', label: 'Band', icon: Users },
]

export default function Shell() {
  const { profile, signOut } = useAuth()

  const navigationItems = [
    ...items,
    ...(profile?.role === 'admin'
      ? [{ to: '/app/admin', label: 'Admin', icon: ShieldCheck }]
      : []),
  ]

  const side = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
      isActive ? 'bg-raised text-stage' : 'text-mute hover:text-white'
    }`

  const mobileTab = ({ isActive }) =>
    `flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
      isActive ? 'bg-raised text-stage' : 'text-mute hover:text-white'
    }`

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-60 shrink-0 flex-col gap-1 border-r border-line bg-panel p-4 md:flex">
        <Link to="/" className="mb-6 flex items-center gap-2 px-3 font-display text-xl font-semibold">
          <img src="/vibes-badge.svg" alt="Vibes Music" className="h-9 w-9 rounded-lg object-cover" /> <span>Vibes</span>
        </Link>

        {navigationItems.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={side}>
            <Icon size={18} /> {label}
          </NavLink>
        ))}

        <div className="mt-auto border-t border-line pt-4">
          <p className="px-3 text-sm font-semibold">{profile?.display_name}</p>
          <p className="px-3 text-xs text-mute">{profile?.role?.toUpperCase()}</p>
          <button
            onClick={signOut}
            className="mt-3 w-full rounded-xl px-3 py-2 text-left text-sm text-mute hover:bg-raised hover:text-white"
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 border-b border-line bg-panel/95 px-3 py-3 backdrop-blur md:hidden">
          <div className="mb-2 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold">
              <img src="/vibes-badge.svg" alt="Vibes Music" className="h-8 w-8 rounded-lg object-cover" /> <span>Vibes</span>
            </Link>
            <button onClick={signOut} className="rounded-lg px-2 py-1 text-xs text-mute hover:bg-raised hover:text-white">
              Sign out
            </button>
          </div>
          <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {navigationItems.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={mobileTab}>
                <Icon size={17} /> {label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="min-w-0 flex-1 px-0 pb-8 pt-5 md:p-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}