import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { supabase } from '../lib/supabase.js'
import { Camera, Save, Users, UserRound } from 'lucide-react'

export default function Band() {
  const { user } = useAuth()
  const [members, setMembers] = useState([])
  const [name, setName] = useState('')
  const [instrument, setInstrument] = useState('')
  const [bio, setBio] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function loadProfiles() {
    setLoading(true)
    const { data, error } = await supabase.from('profiles').select('id,display_name,instrument,bio,photo_url,role').in('role', ['member','admin']).order('display_name')
    if (error) setError(error.message)
    else {
      setMembers(data || [])
      const mine = (data || []).find(member => member.id === user?.id)
      if (mine) { setName(mine.display_name || ''); setInstrument(mine.instrument || ''); setBio(mine.bio || ''); setPhotoUrl(mine.photo_url || '') }
    }
    setLoading(false)
  }
  useEffect(() => { if (user?.id) loadProfiles() }, [user?.id])

  async function saveProfile(event) {
    event.preventDefault(); setSaving(true); setError(''); setMessage('')
    try {
      let nextPhotoUrl = photoUrl
      if (photoFile) {
        if (!photoFile.type.startsWith('image/')) throw new Error('Please choose an image file.')
        if (photoFile.size > 5 * 1024 * 1024) throw new Error('Please choose an image smaller than 5 MB.')
        const ext = photoFile.name.split('.').pop()?.toLowerCase() || 'jpg'
        const path = `member-photos/${user.id}/profile-${Date.now()}.${ext}`
        const { error } = await supabase.storage.from('band-media').upload(path, photoFile, { cacheControl:'3600', upsert:true, contentType:photoFile.type })
        if (error) throw error
        nextPhotoUrl = supabase.storage.from('band-media').getPublicUrl(path).data.publicUrl
      }
      const { error } = await supabase.from('profiles').update({ display_name:name.trim(), instrument:instrument.trim() || null, bio:bio.trim() || null, photo_url:nextPhotoUrl || null }).eq('id',user.id)
      if (error) throw error
      setPhotoUrl(nextPhotoUrl); setPhotoFile(null); setMessage('Your band profile has been saved.')
      await loadProfiles()
    } catch (err) { setError(err.message || 'Could not save your profile.') }
    finally { setSaving(false) }
  }
  const others = members.filter(member => member.id !== user?.id)
  return <div className="mx-auto max-w-5xl px-5">
    <div className="flex items-center gap-2 text-stage"><Users size={22}/><span className="text-sm font-semibold">VIBES BAND</span></div>
    <h1 className="mt-3 font-display text-3xl font-bold">Band profiles</h1>
    <p className="mt-2 text-sm text-mute">Create your own profile and get to know the other band members.</p>
    <section className="mt-7 rounded-2xl border border-line bg-panel p-5 sm:p-7">
      <h2 className="text-xl font-semibold">Your profile</h2>
      <p className="mt-1 text-sm text-mute">You can edit your profile. Other members can view it, but cannot change it.</p>
      <form onSubmit={saveProfile} className="mt-6 grid gap-5 md:grid-cols-[180px_1fr]">
        <div>
          <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-line bg-ink">{photoUrl ? <img src={photoUrl} alt="Your profile" className="h-full w-full object-cover"/> : <UserRound size={54} className="text-mute"/>}</div>
          <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-line px-3 py-2 text-sm hover:border-stage"><Camera size={16}/>Choose photo<input type="file" accept="image/*" className="sr-only" onChange={e=>setPhotoFile(e.target.files?.[0] || null)}/></label>
          {photoFile && <p className="mt-2 break-all text-xs text-mute">{photoFile.name}</p>}
          <p className="mt-2 text-xs text-mute">Maximum image size: 5 MB.</p>
        </div>
        <div className="space-y-4">
          <div><label className="mb-2 block text-sm">Your name</label><input required minLength={2} value={name} onChange={e=>setName(e.target.value)} className="w-full rounded-xl border border-line bg-ink px-4 py-3"/></div>
          <div><label className="mb-2 block text-sm">Instrument / role</label><input value={instrument} onChange={e=>setInstrument(e.target.value)} placeholder="e.g. Lead Guitar, Vocals" className="w-full rounded-xl border border-line bg-ink px-4 py-3"/></div>
          <div><label className="mb-2 block text-sm">Short description</label><textarea rows={4} maxLength={300} value={bio} onChange={e=>setBio(e.target.value)} placeholder="Write a little about yourself and your role in Vibes..." className="w-full rounded-xl border border-line bg-ink px-4 py-3"/><p className="mt-1 text-right text-xs text-mute">{bio.length}/300</p></div>
          <button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-stage px-5 py-3 font-semibold text-black disabled:opacity-50"><Save size={17}/>{saving?'Saving...':'Save profile'}</button>
        </div>
      </form>
      {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
      {message && <p className="mt-4 rounded-xl bg-green-500/10 p-3 text-sm text-green-400">{message}</p>}
    </section>
    <section className="mt-10"><h2 className="font-display text-2xl font-bold">Other band members</h2>
      {loading ? <p className="mt-4 text-mute">Loading profiles...</p> : !others.length ? <p className="mt-4 text-sm text-mute">No other approved member profiles yet.</p> :
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{others.map(member=><article key={member.id} className="overflow-hidden rounded-2xl border border-line bg-panel">
        <div className="aspect-[4/3] bg-ink">{member.photo_url?<img src={member.photo_url} alt={member.display_name} className="h-full w-full object-cover"/>:<div className="flex h-full items-center justify-center"><UserRound size={54} className="text-mute"/></div>}</div>
        <div className="p-4"><h3 className="font-semibold">{member.display_name}</h3>{member.instrument&&<p className="mt-1 text-sm text-stage">{member.instrument}</p>}<p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-mute">{member.bio||'No description added yet.'}</p><p className="mt-3 text-xs text-mute">View only</p></div>
      </article>)}</div>}
    </section>
  </div>
}
