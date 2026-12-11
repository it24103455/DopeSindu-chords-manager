import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Users, ShieldCheck, Clock, RefreshCw, Music2 } from 'lucide-react'

const INSTRUMENTS = [
  'Lead Guitar',
  'Rhythm Guitar',
  'Bass Guitar',
  'Keyboard',
  'Drums',
  'Percussion',
  'Lead Vocals',
  'Backing Vocals',
  'Vocals',
  'Multiple Instruments',
  'Other',
]

export default function Admin() {
  const { user } = useAuth()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadMembers() {
    setLoading(true)
    setError('')
    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, instrument, role, created_at')
      .order('created_at', { ascending: false })

    if (error) setError(error.message)
    else setMembers(data || [])
    setLoading(false)
  }

  useEffect(() => {
    loadMembers()
  }, [])

  async function changeRole(memberId, newRole) {
    if (memberId === user?.id) {
      setError('You cannot change your own role here.')
      return
    }
    if (!window.confirm(`Change this member's role to ${newRole}?`)) return

    setUpdating(memberId)
    setError('')
    setNotice('')
    const { error } = await supabase.rpc('set_member_role', {
      p_user: memberId,
      p_role: newRole,
    })

    if (error) setError(error.message)
    else {
      setNotice('Member role updated.')
      await loadMembers()
    }
    setUpdating(null)
  }

  async function assignInstrument(memberId, instrument) {
    setUpdating(memberId)
    setError('')
    setNotice('')
    const { error } = await supabase.rpc('admin_set_member_instrument', {
      p_user: memberId,
      p_instrument: instrument || null,
    })

    if (error) {
      setError(error.message)
    } else {
      setMembers(current => current.map(member =>
        member.id === memberId ? { ...member, instrument: instrument || null } : member
      ))
      setNotice('Instrument assignment saved.')
    }
    setUpdating(null)
  }

  const pendingCount = members.filter(m => m.role === 'pending').length
  const approvedCount = members.filter(m => m.role === 'member').length

  return (
    <div className="mx-auto max-w-5xl px-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-stage">
            <ShieldCheck size={22} />
            <span className="text-sm font-semibold">ADMINISTRATION</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold">Band Management</h1>
          <p className="mt-2 text-sm text-mute">
            Manage Vibes band members, assign instruments and registration requests.
          </p>
        </div>
        <button onClick={loadMembers} disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm hover:border-stage">
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: 'Total members', value: members.length, icon: Users },
          { label: 'Approved members', value: approvedCount, icon: ShieldCheck },
          { label: 'Pending requests', value: pendingCount, icon: Clock },
        ].map(item => (
          <div key={item.label} className="rounded-2xl border border-line bg-panel p-5">
            <item.icon className="text-stage" size={22} />
            <p className="mt-4 text-2xl font-bold">{item.value}</p>
            <p className="mt-1 text-sm text-mute">{item.label}</p>
          </div>
        ))}
      </div>

      {error && <div className="mt-6 rounded-xl bg-red-500/10 p-4 text-sm text-red-400">{error}</div>}
      {notice && <div className="mt-6 rounded-xl bg-green-500/10 p-4 text-sm text-green-400">{notice}</div>}

      <div className="mt-9">
        <h2 className="mb-4 font-display text-xl font-semibold">Registered members</h2>
        {loading ? <p className="text-mute">Loading members...</p> : members.length === 0 ? (
          <p className="text-mute">No registered members found.</p>
        ) : (
          <div className="space-y-3">
            {members.map(member => (
              <div key={member.id}
                className="flex flex-col gap-4 rounded-2xl border border-line bg-panel p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h3 className="font-semibold">
                    {member.display_name}
                    {member.id === user?.id && <span className="ml-2 text-xs text-stage">(You)</span>}
                  </h3>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Music2 size={15} className="text-stage" />
                    <span className="text-xs text-mute">Assigned instrument</span>
                    <select
                      value={member.instrument || ''}
                      disabled={updating === member.id}
                      onChange={e => assignInstrument(member.id, e.target.value)}
                      className="max-w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm"
                    >
                      <option value="">Not assigned</option>
                      {INSTRUMENTS.map(instrument => (
                        <option key={instrument} value={instrument}>{instrument}</option>
                      ))}
                    </select>
                  </div>
                  <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                    member.role === 'admin' ? 'bg-stage/15 text-stage'
                      : member.role === 'member' ? 'bg-green-500/10 text-green-400'
                        : 'bg-yellow-500/10 text-yellow-400'
                  }`}>
                    {member.role.toUpperCase()}
                  </span>
                </div>

                {member.id !== user?.id && (
                  <div className="flex flex-wrap gap-2">
                    {member.role === 'pending' && (
                      <button disabled={updating === member.id}
                        onClick={() => changeRole(member.id, 'member')}
                        className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:opacity-50">
                        Approve
                      </button>
                    )}
                    {member.role === 'member' && (
                      <button disabled={updating === member.id}
                        onClick={() => changeRole(member.id, 'pending')}
                        className="rounded-lg border border-line px-4 py-2 text-sm hover:border-yellow-500 disabled:opacity-50">
                        Set pending
                      </button>
                    )}
                    <select value={member.role} disabled={updating === member.id}
                      onChange={e => changeRole(member.id, e.target.value)}
                      className="rounded-lg border border-line bg-ink px-3 py-2 text-sm">
                      <option value="pending">Pending</option>
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
