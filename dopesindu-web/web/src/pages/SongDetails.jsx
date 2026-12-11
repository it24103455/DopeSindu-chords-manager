import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { ArrowLeft, Music, FileMusic, RotateCcw, Maximize, Minimize } from 'lucide-react'

const musicalKeys = [
  'C', 'C#', 'D', 'Eb', 'E', 'F',
  'F#', 'G', 'Ab', 'A', 'Bb', 'B',
]

const sharpNotes = [
  'C', 'C#', 'D', 'D#', 'E', 'F',
  'F#', 'G', 'G#', 'A', 'A#', 'B',
]

const flatNotes = [
  'C', 'Db', 'D', 'Eb', 'E', 'F',
  'Gb', 'G', 'Ab', 'A', 'Bb', 'B',
]

function keyIndex(key) {
  if (!key) return -1
  const normalized = key.trim().replace(/m$/, '')
  const enharmonic = { 'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#' }
  const note = enharmonic[normalized] || normalized
  return sharpNotes.indexOf(note)
}

function transposeChords(chordText, semitones, targetKey) {
  if (!chordText || semitones === 0) return chordText

  const useFlats = ['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb'].includes(targetKey)
  const noteNames = useFlats ? flatNotes : sharpNotes

  function transposeNote(note) {
    const index = keyIndex(note)
    if (index < 0) return note
    return noteNames[(index + semitones + 12) % 12]
  }

  function transposeToken(token) {
    const wrapped = token.match(/^([([{]*)(.*?)([)\]}.,;:]*)$/)
    if (!wrapped) return token

    const [, before, core, after] = wrapped
    if (!core) return token

    const slashParts = core.split('/')
    if (slashParts.length > 2) return token

    const chordPart = slashParts[0]
    const bassPart = slashParts[1] || ''
    const chordMatch = chordPart.match(/^([A-G](?:#|b)?)(.*)$/)

    if (!chordMatch) return token

    const [, root, quality] = chordMatch
    const validQuality = /^(?:(?:maj|min|m|M|dim|aug|sus2|sus4|sus|add\d+|no\d+|omit\d+|b\d+|#\d+|6|7|9|11|13|5|2|4|°|ø|\+|-))*$/

    // Only transpose complete, recognized chord symbols. Ordinary words are left untouched.
    if (!validQuality.test(quality)) return token

    let transposed = transposeNote(root) + quality

    if (bassPart) {
      if (!/^[A-G](?:#|b)?$/.test(bassPart)) return token
      transposed += '/' + transposeNote(bassPart)
    }

    return before + transposed + after
  }

  // Keep spaces, line breaks and separators exactly as entered.
  return chordText.replace(/\[[^\]]+\]|[^\s|,;]+/g, transposeToken)
}

export default function SongDetails() {
  const { id } = useParams()

  const [song, setSong] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState('both')
  const [targetKey, setTargetKey] = useState('C')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const displayRef = useRef(null)

  useEffect(() => {
    async function loadSong() {
      const { data, error } = await supabase
        .from('songs')
        .select('*')
        .eq('id', id)
        .single()

      if (error) {
        setError(error.message)
      } else {
        setSong(data)
        setTargetKey(data.performance_key || data.original_key || 'C')
      }

      setLoading(false)
    }

    loadSong()
  }, [id])

  useEffect(() => {
    const syncFullscreenState = () => setIsFullscreen(document.fullscreenElement === displayRef.current)
    document.addEventListener('fullscreenchange', syncFullscreenState)
    return () => document.removeEventListener('fullscreenchange', syncFullscreenState)
  }, [])

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement === displayRef.current) await document.exitFullscreen()
      else await displayRef.current?.requestFullscreen?.()
    } catch {
      setError('Full-screen mode is not available in this browser. Try your browser menu or rotate your phone.')
    }
  }

  if (loading) {
    return <div className="p-8 text-mute">Loading song...</div>
  }

  if (error || !song) {
    return (
      <div className="p-8">
        <p className="text-red-400">{error || 'Song not found.'}</p>
        <Link to="/app/songs" className="mt-4 inline-block text-stage">
          Back to songs
        </Link>
      </div>
    )
  }

  const baseKey = song.performance_key || song.original_key || 'C'
  const baseIndex = keyIndex(baseKey)
  const targetIndex = keyIndex(targetKey)
  const semitones = baseIndex >= 0 && targetIndex >= 0
    ? (targetIndex - baseIndex + 12) % 12
    : 0

  const lyrics = song.lyrics || []
  const chords = song.chords || []
  const completeLyrics = lyrics.map(section => section.text || '').filter(Boolean).join('\n\n')
  const chordSections = chords.map((section, index) => ({
    label: section.label || section.type || `Section ${index + 1}`,
    text: section.text || '',
  }))

  return (
    <div className="mx-auto max-w-5xl px-5 pb-12">
      <Link
        to="/app/songs"
        className="inline-flex items-center gap-2 text-sm text-mute hover:text-stage"
      >
        <ArrowLeft size={17} />
        Back to songs
      </Link>

      <div className="mt-7 rounded-2xl border border-line bg-panel p-6 sm:p-8">
        <div className="flex items-center gap-3 text-stage">
          <Music size={24} />
          <span className="text-sm font-semibold">SONG DETAILS</span>
        </div>

        <h1 className="mt-5 font-display text-3xl font-bold">
          {song.title}
        </h1>

        <p className="mt-2 text-mute">
          {song.artist || 'Unknown artist'}
        </p>

        <div className="mt-6 flex flex-wrap gap-2 text-sm">
          {song.original_key && (
            <span className="rounded-lg bg-raised px-3 py-2">
              Original key: {song.original_key}
            </span>
          )}

          <span className="rounded-lg bg-stage/10 px-3 py-2 text-stage">
            Displaying in: {targetKey}
          </span>

          {song.bpm && (
            <span className="rounded-lg bg-raised px-3 py-2">
              {song.bpm} BPM
            </span>
          )}

          {song.genre && (
            <span className="rounded-lg bg-raised px-3 py-2">
              {song.genre}
            </span>
          )}
        </div>
      </div>

      <div className="mt-7 rounded-2xl border border-line bg-panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold">Transpose song</h2>
            <p className="mt-1 text-sm text-mute">
              Change the displayed chord key. Your saved original chords remain unchanged.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="song-key" className="text-sm text-mute">Key</label>
            <select
              id="song-key"
              value={targetKey}
              onChange={e => setTargetKey(e.target.value)}
              className="rounded-xl border border-line bg-ink px-4 py-3 text-sm outline-none focus:border-stage"
            >
              {musicalKeys.map(key => (
                <option key={key} value={key}>{key}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setTargetKey(baseKey)}
              title="Reset key"
              className="rounded-xl border border-line p-3 text-mute hover:text-stage"
            >
              <RotateCcw size={17} />
            </button>
          </div>
        </div>

        <p className="mt-3 text-xs text-mute">
          Source key: {baseKey} · Transposition: {semitones === 0 ? 'No change' : `${semitones} semitone${semitones === 1 ? '' : 's'} up`}
        </p>
      </div>

      <div className="mt-7">
        <h2 className="mb-4 font-display text-xl font-semibold">Display settings</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { value: 'lyrics', label: 'Lyrics only' },
              { value: 'chords', label: 'Chords only' },
              { value: 'both', label: 'Both' },
            ].map(option => (
              <button key={option.value} onClick={() => setView(option.value)}
                className={`rounded-xl px-5 py-3 text-sm font-semibold ${view === option.value ? 'bg-stage text-black' : 'border border-line bg-panel text-mute hover:text-white'}`}>
                {option.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit full screen' : 'View full screen'}
            aria-label={isFullscreen ? 'Exit full screen' : 'View full screen'}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-panel px-4 py-3 text-sm font-semibold text-stage hover:bg-raised">
            {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
            <span>{isFullscreen ? 'Exit full screen' : 'Full screen'}</span>
          </button>
        </div>
      </div>

      <div ref={displayRef} className={`mt-6 grid items-stretch gap-5 ${isFullscreen ? 'fixed inset-0 z-[100] m-0 h-[100dvh] w-screen grid-rows-1 overflow-auto bg-black p-3 sm:p-5' : ''} ${view === 'both' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
        {(view === 'lyrics' || view === 'both') && (
          <div className={`min-w-0 rounded-2xl border border-line bg-panel p-4 sm:p-6 ${isFullscreen ? 'flex min-h-0 flex-col overflow-auto' : ''}`}>
            <div className="mb-4 flex shrink-0 items-center gap-2">
              <FileMusic className="text-stage" size={20} />
              <h2 className="font-semibold">Lyrics</h2>
            </div>

            {completeLyrics ? (
              <pre className={`whitespace-pre-wrap break-words font-sans text-white ${isFullscreen ? 'flex-1 text-[clamp(0.9rem,2.4vh,1.8rem)] leading-[1.55]' : 'text-base leading-8'}`}>{completeLyrics}</pre>
            ) : <p className="text-sm text-mute">No lyrics added yet.</p>}
          </div>
        )}

        {(view === 'chords' || view === 'both') && (
          <div className={`min-w-0 rounded-2xl border border-line bg-panel p-4 sm:p-5 ${isFullscreen ? 'flex min-h-0 flex-col overflow-auto' : ''}`}>
            <div className="mb-3 flex shrink-0 items-center gap-2">
              <Music className="shrink-0 text-stage" size={20} />
              <h2 className="font-semibold">Chords · {targetKey}</h2>
            </div>

            {chordSections.some(section => section.text) ? (
              <div className={`grid min-w-0 gap-3 ${isFullscreen ? 'flex-1 content-start grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'}`}>
                {chordSections.map((section, index) => section.text ? (
                  <div key={index} className={`min-w-0 rounded-xl border border-line bg-ink/70 p-3 ${isFullscreen ? 'flex flex-col justify-center' : ''}`}>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-stage">{section.label}</h3>
                    <pre className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] font-mono text-white ${isFullscreen ? 'text-[clamp(0.9rem,2.5vh,1.8rem)] leading-[1.5]' : 'text-[clamp(0.7rem,1.8vw,0.95rem)] leading-relaxed'}`}>{transposeChords(section.text, semitones, targetKey)}</pre>
                  </div>
                ) : null)}
              </div>
            ) : <p className="text-sm text-mute">No chords added yet.</p>}
          </div>
        )}
      </div>

      {song.notes && (
        <div className="mt-6 rounded-2xl border border-line bg-panel p-6">
          <h2 className="mb-3 font-semibold">Band notes</h2>
          <p className="whitespace-pre-wrap text-sm leading-7 text-mute">
            {song.notes}
          </p>
        </div>
      )}
    </div>
  )
}
