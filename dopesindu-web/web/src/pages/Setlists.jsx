import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  ListMusic, Plus, X, Trash2, Music, ChevronUp, ChevronDown,
  CalendarDays, MapPin, Save, RefreshCw
} from 'lucide-react'

export default function Setlists() {
  const [setlists, setSetlists] = useState([])
  const [songs, setSongs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [venue, setVenue] = useState('')
  const [activeId, setActiveId] = useState(null)
  const [selectedSong, setSelectedSong] = useState('')
  const [items, setItems] = useState([])
  const [busy, setBusy] = useState(false)

  async function loadData() {
    setLoading(true)
    setError('')
    const [setlistResult, songResult] = await Promise.all([
      supabase.from('setlists').select('*').order('event_date', { ascending: true }),
      supabase.from('songs').select('id,title,artist,original_key,performance_key,bpm').order('title'),
    ])
    if (setlistResult.error || songResult.error) {
      setError(setlistResult.error?.message || songResult.error?.message)
      setLoading(false)
      return
    }
    setSetlists(setlistResult.data || [])
    setSongs(songResult.data || [])
    setLoading(false)
  }

  async function loadItems(setlistId) {
    setActiveId(setlistId)
    setError('')
    const { data, error } = await supabase
      .from('setlist_items')
      .select('id,position,song:songs(id,title,artist,original_key,performance_key,bpm)')
      .eq('setlist_id', setlistId)
      .order('position')
    if (error) setError(error.message)
    else setItems(data || [])
  }

  useEffect(() => { loadData() }, [])

  async function createSetlist(e) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    setError('')
    const { data, error } = await supabase.from('setlists').insert({
      name: name.trim(),
      event_date: eventDate || null,
      venue: venue.trim() || null,
    }).select().single()
    if (error) setError(error.message)
    else {
      setShowForm(false)
      setName('')
      setEventDate('')
      setVenue('')
      await loadData()
      await loadItems(data.id)
    }
    setSaving(false)
  }

  async function addSong() {
    if (!selectedSong || !activeId) return
    setBusy(true)
    setError('')
    const { error } = await supabase.from('setlist_items').insert({
      setlist_id: activeId,
      song_id: selectedSong,
      position: items.length + 1,
    })
    if (error) setError(error.message)
    else {
      setSelectedSong('')
      await loadItems(activeId)
    }
    setBusy(false)
  }

  async function removeSong(item) {
    if (!window.confirm(`Remove "${item.song?.title}" from this setlist?`)) return
    setBusy(true)
    const { error } = await supabase.from('setlist_items').delete().eq('id', item.id)
    if (error) setError(error.message)
    else {
      const remaining = items.filter(row => row.id !== item.id)
      const reordered = remaining.map((row, index) => ({ ...row, position: index + 1 }))
      for (const row of reordered) {
        const result = await supabase.from('setlist_items').update({ position: row.position }).eq('id', row.id)
        if (result.error) { setError(result.error.message); break }
      }
      await loadItems(activeId)
    }
    setBusy(false)
  }

  async function moveItem(index, direction) {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= items.length || busy) return
    const reordered = [...items]
    ;[reordered[index], reordered[nextIndex]] = [reordered[nextIndex], reordered[index]]
    setItems(reordered)
    setBusy(true)
    const ids = reordered.map(row => row.id)
    const { error } = await supabase.rpc('reorder_setlist', {
      p_setlist: activeId,
      p_items: ids,
    })
    if (error) {
      setError(error.message)
      await loadItems(activeId)
    } else {
      await loadItems(activeId)
    }
    setBusy(false)
  }

  async function deleteSetlist(setlist) {
    if (!window.confirm(`Delete the setlist "${setlist.name}"? This cannot be undone.`)) return
    const { error } = await supabase.from('setlists').delete().eq('id', setlist.id)
    if (error) setError(error.message)
    else {
      if (activeId === setlist.id) { setActiveId(null); setItems([]) }
      await loadData()
    }
  }

  const usedSongIds = new Set(items.map(item => item.song?.id))
  const availableSongs = songs.filter(song => !usedSongIds.has(song.id))

  return (
    <div className="mx-auto max-w-6xl px-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-stage">
            <ListMusic size={22} />
            <span className="text-sm font-semibold">PERFORMANCE PLANNER</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold">Setlists</h1>
          <p className="mt-2 text-sm text-mute">Build the song order for your next Vibes performance.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 rounded-xl bg-stage px-5 py-3 font-semibold text-black hover:brightness-110">
          <Plus size={18} /> New setlist
        </button>
      </div>

      {error && <div className="mt-5 rounded-xl bg-red-500/10 p-4 text-sm text-red-400">{error}</div>}

      {loading ? <p className="mt-8 text-mute">Loading setlists...</p> : (
        <div className="mt-8 grid gap-5 lg:grid-cols-[0.85fr_1.15fr]">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Your setlists</h2>
              <button onClick={loadData} className="rounded-lg p-2 text-mute hover:text-stage" title="Refresh"><RefreshCw size={17} /></button>
            </div>
            {setlists.length === 0 ? (
              <div className="rounded-2xl border border-line bg-panel p-8 text-center">
                <ListMusic size={34} className="mx-auto text-mute" />
                <p className="mt-3 font-semibold">No setlists yet</p>
                <p className="mt-1 text-sm text-mute">Create one for your next show.</p>
              </div>
            ) : setlists.map(setlist => (
              <div key={setlist.id} className={`rounded-2xl border bg-panel p-4 ${activeId === setlist.id ? 'border-stage' : 'border-line'}`}>
                <button onClick={() => loadItems(setlist.id)} className="w-full text-left">
                  <h3 className="font-semibold">{setlist.name}</h3>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-mute">
                    {setlist.event_date && <span className="flex items-center gap-1"><CalendarDays size={13} />{setlist.event_date}</span>}
                    {setlist.venue && <span className="flex items-center gap-1"><MapPin size={13} />{setlist.venue}</span>}
                  </div>
                </button>
                <div className="mt-3 flex justify-end">
                  <button onClick={() => deleteSetlist(setlist)} className="rounded-lg p-2 text-mute hover:bg-red-500/10 hover:text-red-400" title="Delete setlist"><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </section>

          <section className="rounded-2xl border border-line bg-panel p-5">
            {!activeId ? (
              <div className="py-12 text-center">
                <Music size={36} className="mx-auto text-mute" />
                <h2 className="mt-4 font-semibold">Choose a setlist</h2>
                <p className="mt-2 text-sm text-mute">Select a setlist to add songs and arrange the performance order.</p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold">{setlists.find(row => row.id === activeId)?.name}</h2>
                    <p className="mt-1 text-sm text-mute">{items.length} song{items.length === 1 ? '' : 's'} in performance order</p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <select value={selectedSong} onChange={e => setSelectedSong(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-line bg-ink px-3 py-3 text-sm outline-none focus:border-stage">
                    <option value="">Choose a song to add...</option>
                    {availableSongs.map(song => <option key={song.id} value={song.id}>{song.title}{song.artist ? ` — ${song.artist}` : ''}</option>)}
                  </select>
                  <button onClick={addSong} disabled={!selectedSong || busy} className="flex items-center justify-center gap-2 rounded-xl bg-stage px-4 py-3 text-sm font-semibold text-black disabled:opacity-40"><Plus size={17} /> Add song</button>
                </div>

                <div className="mt-5 space-y-2">
                  {items.length === 0 ? <p className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-mute">No songs in this setlist. Add songs from your library above.</p> : items.map((item, index) => (
                    <div key={item.id} className="flex items-center gap-3 rounded-xl border border-line bg-ink p-3">
                      <span className="w-6 text-center text-sm font-semibold text-stage">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{item.song?.title || 'Unknown song'}</p>
                        <p className="truncate text-xs text-mute">{item.song?.artist || 'Unknown artist'}{item.song?.performance_key || item.song?.original_key ? ` · Key ${item.song.performance_key || item.song.original_key}` : ''}{item.song?.bpm ? ` · ${item.song.bpm} BPM` : ''}</p>
                      </div>
                      <div className="flex items-center">
                        <button disabled={index === 0 || busy} onClick={() => moveItem(index, -1)} className="rounded-lg p-2 text-mute hover:text-stage disabled:opacity-25" title="Move up"><ChevronUp size={18} /></button>
                        <button disabled={index === items.length - 1 || busy} onClick={() => moveItem(index, 1)} className="rounded-lg p-2 text-mute hover:text-stage disabled:opacity-25" title="Move down"><ChevronDown size={18} /></button>
                        <button disabled={busy} onClick={() => removeSong(item)} className="rounded-lg p-2 text-mute hover:text-red-400 disabled:opacity-25" title="Remove song"><X size={17} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4">
          <form onSubmit={createSetlist} className="my-auto w-full max-w-lg space-y-4 rounded-2xl border border-line bg-panel p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">Create setlist</h2>
              <button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-2 text-mute hover:bg-raised"><X size={20} /></button>
            </div>
            <div><label className="mb-2 block text-sm">Setlist name *</label><input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Saturday Night Live" className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-stage" /></div>
            <div><label className="mb-2 block text-sm">Event date</label><input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-stage" /></div>
            <div><label className="mb-2 block text-sm">Venue</label><input value={venue} onChange={e => setVenue(e.target.value)} placeholder="Venue name" className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-stage" /></div>
            <button disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-stage px-4 py-3 font-semibold text-black disabled:opacity-50"><Save size={17} />{saving ? 'Creating...' : 'Create setlist'}</button>
          </form>
        </div>
      )}
    </div>
  )
}
