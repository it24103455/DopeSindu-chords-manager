import { NavLink, Outlet, Link } from 'react-router-dom'
import { Music2, ListMusic, Radio, Users, ShieldCheck, Sparkles, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'

const items = [
  { to: '/app/songs', label: 'Song library', icon: Music2 },
  { to: '/app/ai-chords', label: 'Chord assistant', icon: Sparkles },
  { to: '/app/setlists', label: 'Setlists', icon: ListMusic },
  { to: '/app/live', label: 'Live stage', icon: Radio },
  { to: '/app/band', label: 'Band members', icon: Users },
]

export default function Shell() {
  const { profile, signOut } = useAuth()
  const navigationItems = [
    ...items,
    ...(profile?.role === 'admin' ? [{ to: '/app/admin', label: 'Administration', icon: ShieldCheck }] : []),
  ]
  const navClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${isActive
      ? 'bg-white text-[#11141b] shadow-lg shadow-black/20'
      : 'text-mute hover:bg-white/[.055] hover:text-white'}`

  return (
    <div className="min-h-screen bg-ink md:flex">
      <aside className="hidden w-[264px] shrink-0 flex-col border-r border-line/80 bg-[#0e1118] px-5 py-6 md:flex">
        <Link to="/" className="mb-10 flex items-center gap-3 px-2">
          <img src="/dopesindu-mark.svg" alt="DopeSindu" className="h-11 w-11 rounded-xl object-contain" />
          <span className="font-display text-lg font-bold tracking-wide">DOPE<span className="text-mute">SINDU</span></span>
        </Link>
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.24em] text-mute/70">Workspace</p>
        <nav className="flex flex-col gap-1.5">
          {navigationItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={navClass}>
              <Icon size={18} strokeWidth={1.8} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl border border-line bg-panel/80 p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-white/80 shadow-[0_0_10px_rgba(255,255,255,.45)]" />
            <span className="text-[10px] font-semibold uppercase tracking-[.2em] text-mute">Band workspace</span>
          </div>
          <p className="truncate text-sm font-semibold">{profile?.display_name || 'DopeSindu member'}</p>
          <p className="mt-1 text-[10px] uppercase tracking-[.16em] text-mute">{profile?.role || 'Member'}</p>
          <button onClick={signOut} className="mt-4 flex w-full items-center gap-2 rounded-lg border border-line px-3 py-2 text-left text-xs text-mute hover:bg-raised hover:text-white">
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 border-b border-line/80 bg-[#0e1118]/95 px-4 py-3 backdrop-blur-xl md:hidden">
          <div className="mb-3 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5 font-display text-base font-bold tracking-wide">
              <img src="/dopesindu-mark.svg" alt="" className="h-8 w-8 rounded-lg object-contain" /> DOPE SINDU
            </Link>
            <button onClick={signOut} aria-label="Sign out" className="rounded-lg border border-line p-2 text-mute"><LogOut size={16}/></button>
          </div>
          <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {navigationItems.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={({isActive}) => `flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${isActive ? 'border-white bg-white text-[#11141b]' : 'border-line bg-panel text-mute'}`}>
                <Icon size={15}/> {label}
              </NavLink>
            ))}
          </nav>
        </header>
        <main className="min-w-0 px-0 pb-10 pt-5 md:px-9 md:pt-9 xl:px-12">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
