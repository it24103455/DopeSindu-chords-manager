import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  Music, Plus, Search, X, Trash2, Pencil, RefreshCw
} from 'lucide-react'
import { Link } from 'react-router-dom'
import SongSectionsEditor, {
  createSection,
  sectionsFromSong,
} from '../components/SongSectionsEditor'

const emptyForm = {
  title: '',
  artist: '',
  original_key: '',
  performance_key: '',
  bpm: '',
  genre: '',
  notes: '',
}

export default function Songs() {
  const [songs, setSongs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [sections, setSections] = useState([createSection()])
  const [lyricsText, setLyricsText] = useState('')

  async function loadSongs() {
    setLoading(true)
    setError('')

    const { data, error } = await supabase
      .from('songs')
      .select('*')
      .order('title', { ascending: true })

    if (error) {
      setError(error.message)
    } else {
      setSongs(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadSongs()
  }, [])

 function openAddForm() {
  setEditingId(null)
  setForm(emptyForm)
  setSections([createSection()])
  setLyricsText('')
  setShowForm(true)
}

function openEditForm(song) {
  setEditingId(song.id)

  setForm({
    title: song.title || '',
    artist: song.artist || '',
    original_key: song.original_key || '',
    performance_key: song.performance_key || '',
    bpm: song.bpm || '',
    genre: song.genre || '',
    notes: song.notes || '',
  })

  setSections(sectionsFromSong(song.lyrics, song.chords))
  setLyricsText((song.lyrics || []).map(section => section.text || '').filter(Boolean).join('\n\n'))
  setShowForm(true)
}

 async function saveSong(e) {
  e.preventDefault()
  setSaving(true)
  setError('')

  const songData = {
    title: form.title.trim(),
    artist: form.artist.trim() || null,
    original_key: form.original_key || null,
    performance_key: form.performance_key || null,
    bpm: form.bpm ? Number(form.bpm) : null,
    genre: form.genre.trim() || null,

    lyrics: lyricsText.trim() ? [{ type: 'lyrics', label: 'Complete Lyrics', text: lyricsText }] : [],

    chords: sections.map(section => ({
      type: section.type.toLowerCase().replaceAll(' ', '_'),
      label: section.label,
      text: section.chords,
    })),

    notes: form.notes.trim() || null,
  }

  const result = editingId
    ? await supabase.from('songs').update(songData).eq('id', editingId)
    : await supabase.from('songs').insert(songData)

  if (result.error) {
    setError(result.error.message)
  } else {
    setShowForm(false)
    setForm(emptyForm)
    setSections([createSection()])
    setLyricsText('')
    setEditingId(null)
    await loadSongs()
  }

  setSaving(false)
}

  async function deleteSong(song) {
    
    if (!window.confirm(`Delete "${song.title}"? This cannot be undone.`)) {
      return
    }

    const { error } = await supabase
      .from('songs')
      .delete()
      .eq('id', song.id)

    if (error) {
      setError(error.message)
    } else {
      await loadSongs()
    }
  }

  const filteredSongs = songs.filter(song =>
    `${song.title} ${song.artist || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  return (
    <div className="mx-auto max-w-6xl px-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-stage">
            <Music size={22} />
            <span className="text-sm font-semibold">MUSIC LIBRARY</span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold">
            Songs
          </h1>

          <p className="mt-2 text-sm text-mute">
            Manage your band's songs, lyrics and chords.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center gap-2 rounded-xl bg-stage px-5 py-3 font-semibold text-black hover:brightness-110"
        >
          <Plus size={18} />
          Add song
        </button>
      </div>

      <div className="mt-8 flex items-center gap-3 rounded-xl border border-line bg-panel px-4">
        <Search size={19} className="text-mute" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search songs or artists..."
          className="w-full bg-transparent py-4 text-sm outline-none"
        />
        <button onClick={loadSongs} title="Refresh songs">
          <RefreshCw size={17} className="text-mute" />
        </button>
      </div>

      {error && (
        <div className="mt-5 rounded-xl bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="mt-8">
        <p className="mb-4 text-sm text-mute">
          {songs.length} songs in your library
        </p>

        {loading ? (
          <p className="text-mute">Loading songs...</p>
        ) : filteredSongs.length === 0 ? (
          <div className="rounded-2xl border border-line bg-panel p-12 text-center">
            <Music size={38} className="mx-auto text-mute" />
            <h2 className="mt-4 text-lg font-semibold">No songs found</h2>
            <p className="mt-2 text-sm text-mute">
              Add your first song to start building your library.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSongs.map(song => (
              <Link
                to={`/app/songs/${song.id}`}  
                key={song.id}
                className="rounded-2xl border border-line bg-panel p-5"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-raised text-stage">
                    <Music size={22} />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
  e.preventDefault()
  e.stopPropagation()
  openEditForm(song)
}}
                      className="rounded-lg p-2 text-mute hover:bg-raised hover:text-white"
                      title="Edit song"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      onClick={(e) => {
  e.preventDefault()
  e.stopPropagation()
  deleteSong(song)
}}
                      className="rounded-lg p-2 text-mute hover:bg-red-500/10 hover:text-red-400"
                      title="Delete song"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                <h3 className="mt-5 text-lg font-semibold">
                  {song.title}
                </h3>

                <p className="mt-1 text-sm text-mute">
                  {song.artist || 'Unknown artist'}
                </p>

                <div className="mt-5 flex flex-wrap gap-2 text-xs">
                  {song.original_key && (
                    <span className="rounded-lg bg-raised px-3 py-2">
                      Original: {song.original_key}
                    </span>
                  )}

                  {song.performance_key && (
                    <span className="rounded-lg bg-stage/10 px-3 py-2 text-stage">
                      Playing: {song.performance_key}
                    </span>
                  )}

                  {song.bpm && (
                    <span className="rounded-lg bg-raised px-3 py-2">
                      {song.bpm} BPM
                    </span>
                  )}
                </div>

                {song.genre && (
                  <p className="mt-4 text-xs text-mute">
                    {song.genre}
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl border border-line bg-panel p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">
                {editingId ? 'Edit song' : 'Add new song'}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-mute hover:bg-raised"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveSong} className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  ['title', 'Song title', true],
                  ['artist', 'Artist', false],
                  ['original_key', 'Original key', false],
                  ['performance_key', 'Performance key', false],
                  ['bpm', 'BPM', false],
                  ['genre', 'Genre', false],
                ].map(([name, label, required]) => (
                  <div key={name}>
                    <label className="mb-2 block text-sm">{label}</label>
                    <input
                      value={form[name]}
                      onChange={e => setForm({
                        ...form,
                        [name]: e.target.value,
                      })}
                      required={required}
                      type={name === 'bpm' ? 'number' : 'text'}
                      min={name === 'bpm' ? 20 : undefined}
                      max={name === 'bpm' ? 300 : undefined}
                      className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-stage"
                    />
                  </div>
                ))}
              </div>

             <div>
  <div className="mb-3">
    <h3 className="text-lg font-semibold">Song structure</h3>
    <p className="mt-1 text-sm text-mute">
      Enter all lyrics together, then organize the chords into sections.
    </p>
  </div>

  <SongSectionsEditor
    sections={sections}
    onChange={setSections}
    lyrics={lyricsText}
    onLyricsChange={setLyricsText}
  />
</div>

             

              <div>
                <label className="mb-2 block text-sm">Private notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm({
                    ...form,
                    notes: e.target.value,
                  })}
                  rows={2}
                  placeholder="Optional notes for band members..."
                  className="w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-stage"
                />
              </div>

              {error && (
                <p className="text-sm text-red-400">{error}</p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-stage px-4 py-3 font-semibold text-black hover:brightness-110 disabled:opacity-50"
              >
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add song'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}