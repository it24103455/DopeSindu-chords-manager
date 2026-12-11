import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import {
  ArrowRight, AudioLines, FileAudio, Music2, Sparkles, Upload,
  Youtube, X, Info, CheckCircle2, Save
} from 'lucide-react'

const languages = ['Auto detect', 'Sinhala', 'Tamil', 'English', 'Hindi', 'Other']
const instruments = ['Guitar', 'Piano / Keyboard', 'Ukulele', 'All instruments']
const levels = ['Beginner', 'Intermediate', 'Advanced']

function isYouTubeUrl(value) {
  try {
    const url = new URL(value)
    return ['youtube.com', 'www.youtube.com', 'youtu.be', 'm.youtube.com'].includes(url.hostname)
  } catch {
    return false
  }
}

export default function AIChordGenerator() {
  const [youtubeUrl, setYoutubeUrl] = useState('')
  const [file, setFile] = useState(null)
  const [language, setLanguage] = useState('Auto detect')
  const [instrument, setInstrument] = useState('Guitar')
  const [level, setLevel] = useState('Intermediate')
  const [message, setMessage] = useState('')
  const [working, setWorking] = useState(false)
  const [result, setResult] = useState(null)
  const inputRef = useRef(null)

  const detectedSong = result?.songs?.[0] || null
  const detectedSections = (detectedSong?.sections || []).map((section, index) => ({
    type: section.type || 'section',
    label: section.label?.trim() || `${(section.type || 'Section').replaceAll('_', ' ').replace(/^\\w/, letter => letter.toUpperCase())} ${index + 1}`,
    lines: section.lines || [],
  }))

  async function saveDetectedSong() {
    if (!detectedSong) return
    setWorking(true)
    setMessage('Saving the detected song to your Vibes library...')
    const lyrics = detectedSections.map(section => ({
      type: section.type,
      label: section.label,
      text: section.lines.map(line => line.lyrics || '').join('\\n'),
    }))
    const chords = detectedSections.map(section => ({
      type: section.type,
      label: section.label,
      text: section.lines.map(line => (line.chords || [])
        .slice().sort((a, b) => (a.offset ?? 0) - (b.offset ?? 0))
        .map(item => item.chord).join('  ')).join('\\n'),
    }))
    const { error } = await supabase.from('songs').insert({
      title: (detectedSong.title || file?.name || 'Untitled song').replace(/\\.(mp3|wav|m4a|flac)$/i, ''),
      artist: detectedSong.artist || null,
      original_key: detectedSong.detectedKey?.tonic || null,
      bpm: detectedSong.bpm || null,
      genre: detectedSong.category || null,
      lyrics,
      chords,
    })
    setWorking(false)
    if (error) setMessage('Could not save song: ' + error.message)
    else setMessage('Song saved to your Vibes library! Open Songs to view and edit it.')
  }

  function chooseFile(event) {
    const selected = event.target.files?.[0]
    if (!selected) return
    if (!selected.type.startsWith('audio/')) {
      setMessage('Please choose an audio file such as MP3 or WAV.')
      return
    }
    setFile(selected)
    setYoutubeUrl('')
    setMessage('')
  }

  async function submitRequest(event) {
    event.preventDefault()
    setMessage('')
    setResult(null)

    if (!file) {
      setMessage('For now, upload an audio file. YouTube link processing is not supported by this connection.')
      return
    }
    if (file.size > 25 * 1024 * 1024) {
      setMessage('Please choose an audio file smaller than 25 MB.')
      return
    }
    if (!supabase) {
      setMessage('Supabase is not configured. Please check your app connection.')
      return
    }

    setWorking(true)
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
        reader.onerror = () => reject(new Error('Could not read the selected audio file.'))
        reader.readAsDataURL(file)
      })

      setMessage('Uploading audio securely and starting chord analysis...')
      const submitted = await supabase.functions.invoke('jamjam-convert', {
        body: { action: 'submit', fileName: file.name, mimeType: file.type || 'application/octet-stream', fileBase64: base64 },
      })
      if (submitted.error) throw submitted.error
      if (submitted.data?.error) throw new Error(submitted.data.error)

      const jobId = submitted.data?.job?.id
      if (!jobId) throw new Error('Jam Jam did not return a conversion job ID.')
      setMessage('Analysis started. Waiting for Jam Jam to detect the song sections and chords...')

      let job = submitted.data.job
      for (let attempt = 0; attempt < 60 && !['done', 'failed', 'cancelled'].includes(job.phase); attempt++) {
        await new Promise(resolve => setTimeout(resolve, 2500))
        const checked = await supabase.functions.invoke('jamjam-convert', { body: { action: 'status', jobId } })
        if (checked.error) throw checked.error
        if (checked.data?.error) throw new Error(checked.data.error)
        job = checked.data.job
        setMessage(`Analysing audio... ${job.percent ?? 0}% complete`)
      }

      if (job.phase !== 'done') {
        if (['failed', 'cancelled'].includes(job.phase)) throw new Error(job.problem?.detail || job.problem?.title || 'The audio analysis did not complete.')
        setMessage('The analysis is still processing. Your job ID is ' + jobId + '. Please try again in a moment.')
        return
      }

      const fetched = await supabase.functions.invoke('jamjam-convert', { body: { action: 'result', jobId } })
      if (fetched.error) throw fetched.error
      if (fetched.data?.error) throw new Error(fetched.data.error)
      setResult(fetched.data.songbook)
      setMessage('Chord analysis completed! Review the detected songbook below. Nothing has been saved to your library yet.')
    } catch (error) {
      setMessage(error.message || 'Something went wrong while analysing the audio.')
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-5 pb-12">
      <div className="flex flex-wrap items-center gap-2 text-stage">
        <Sparkles size={21} />
        <span className="text-sm font-semibold tracking-wide">VIBES AI MUSIC ASSISTANT</span>
        <span className="rounded-full border border-stage/30 bg-stage/10 px-2.5 py-1 text-xs text-stage">Connected</span>
      </div>

      <div className="mt-4 max-w-3xl">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">Turn a song into a chord sheet.</h1>
        <p className="mt-3 text-sm leading-6 text-mute sm:text-base">
          Add a YouTube link or an audio file. The planned assistant will identify the key,
          tempo and chord progression, then organise them into song sections.
        </p>
      </div>

      <form onSubmit={submitRequest} className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_0.85fr]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-semibold"><Youtube size={19} className="text-red-400" /> YouTube link</h2>
            <input
              value={youtubeUrl}
              onChange={event => { setYoutubeUrl(event.target.value); if (event.target.value) setFile(null); setMessage('') }}
              placeholder="Paste a YouTube song link..."
              className="mt-4 w-full rounded-xl border border-line bg-ink px-4 py-3 text-sm outline-none focus:border-stage"
              type="url"
            />
            {youtubeUrl && (
              <p className={`mt-2 text-xs ${isYouTubeUrl(youtubeUrl) ? 'text-green-400' : 'text-red-400'}`}>
                {isYouTubeUrl(youtubeUrl) ? 'YouTube link recognised' : 'Please enter a valid YouTube link'}
              </p>
            )}
            <div className="my-5 flex items-center gap-3 text-xs text-mute"><span className="h-px flex-1 bg-line" />OR<span className="h-px flex-1 bg-line" /></div>
            <input ref={inputRef} type="file" accept="audio/*,.mp3,.wav,.m4a,.flac" onChange={chooseFile} className="hidden" />
            {file ? (
              <div className="flex items-center gap-3 rounded-xl border border-stage/30 bg-stage/5 p-4">
                <FileAudio className="shrink-0 text-stage" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-mute">{(file.size / (1024 * 1024)).toFixed(1)} MB · Selected on this device</p>
                </div>
                <button type="button" onClick={() => { setFile(null); if (inputRef.current) inputRef.current.value = '' }} className="rounded-lg p-2 text-mute hover:text-white" aria-label="Remove audio"><X size={18} /></button>
              </div>
            ) : (
              <button type="button" onClick={() => inputRef.current?.click()} className="flex w-full flex-col items-center rounded-xl border border-dashed border-line bg-ink/60 px-4 py-7 text-center hover:border-stage">
                <Upload size={25} className="text-stage" />
                <span className="mt-3 text-sm font-semibold">Upload an audio file</span>
                <span className="mt-1 text-xs text-mute">MP3, WAV, M4A or FLAC</span>
              </button>
            )}
            <p className="mt-3 text-xs leading-5 text-mute">Only use audio you own or have permission to analyse. YouTube links require a supported, permitted audio-processing connection.</p>
          </section>

          <section className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
            <h2 className="font-semibold">Generation preferences</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-mute">Song language
                <select value={language} onChange={e => setLanguage(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-ink px-3 py-3 text-white outline-none focus:border-stage">
                  {languages.map(item => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-sm text-mute">Instrument
                <select value={instrument} onChange={e => setInstrument(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-ink px-3 py-3 text-white outline-none focus:border-stage">
                  {instruments.map(item => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-sm text-mute sm:col-span-2">Chord difficulty
                <select value={level} onChange={e => setLevel(e.target.value)} className="mt-2 w-full rounded-xl border border-line bg-ink px-3 py-3 text-white outline-none focus:border-stage">
                  {levels.map(item => <option key={item}>{item}</option>)}
                </select>
              </label>
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-stage/25 bg-stage/5 p-5 sm:p-6">
            <div className="flex items-center gap-2 text-stage"><AudioLines size={20} /><h2 className="font-semibold">What you'll get</h2></div>
            <ul className="mt-5 space-y-4 text-sm">
              {['Detected musical key and BPM', 'Intro, verse, chorus and bridge', 'Chord progressions for your instrument', 'Suggested capo and strumming pattern', 'Editable chord sheet for your band'].map(item => (
                <li key={item} className="flex items-start gap-3"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-stage" /><span>{item}</span></li>
              ))}
            </ul>
          </section>
          <section className="rounded-2xl border border-line bg-panel p-5">
            <div className="flex items-start gap-3"><Info size={18} className="mt-0.5 shrink-0 text-stage" /><div><h3 className="text-sm font-semibold">Jam Jam audio analysis</h3><p className="mt-2 text-xs leading-5 text-mute">Audio uploads are sent through a secure Supabase Edge Function. Your Jam Jam API key stays on the server and is never exposed in the browser.</p></div></div>
          </section>
          <button
            type="submit"
            disabled={working || !file}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-stage px-5 py-4 font-semibold text-black hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Sparkles size={18} /> {working ? 'Analysing...' : 'Generate chord sheet'} <ArrowRight size={18} />
          </button>
          {message && <p role="status" className="rounded-xl border border-stage/20 bg-stage/5 p-4 text-sm leading-6 text-mute">{message}</p>}
          {detectedSong && <section className="rounded-2xl border border-line bg-panel p-5 sm:p-6 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold">{(detectedSong.title || 'Detected song').replace(/\\.(mp3|wav|m4a|flac)$/i, '')}</h2>
                <p className="mt-1 text-sm text-mute">{detectedSong.artist || 'Artist not identified'}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {detectedSong.detectedKey?.tonic && <span className="rounded-lg bg-stage/10 px-3 py-2 text-stage">Key: {detectedSong.detectedKey.tonic} {detectedSong.detectedKey.scale || ''}</span>}
                  {detectedSong.bpm && <span className="rounded-lg bg-raised px-3 py-2">{detectedSong.bpm} BPM</span>}
                  <span className="rounded-lg bg-raised px-3 py-2">{detectedSong.chords?.length || 0} detected chord types</span>
                </div>
              </div>
              <button type="button" onClick={saveDetectedSong} disabled={working} className="flex items-center gap-2 rounded-xl bg-stage px-4 py-3 text-sm font-semibold text-black disabled:opacity-50"><Save size={17} /> Save to Vibes Library</button>
            </div>
            <div className="mt-6 space-y-5">
              {detectedSections.map((section, index) => (
                <div key={index} className="rounded-xl border border-line bg-ink p-4">
                  <h3 className="mb-3 font-semibold text-stage">{section.label}</h3>
                  {section.lines.map((line, lineIndex) => {
                    const lineChords = (line.chords || []).slice().sort((a, b) => (a.offset ?? 0) - (b.offset ?? 0))
                    return <div key={line.id || lineIndex} className="mb-3 last:mb-0">
                      {lineChords.length > 0 && <div className="mb-1 flex flex-wrap gap-2">{lineChords.map((item, chordIndex) => <span key={chordIndex} className="rounded-md bg-stage/10 px-2 py-1 font-mono text-sm font-semibold text-stage" title={item.tMs != null ? `At ${(item.tMs / 1000).toFixed(1)} seconds` : ''}>{item.chord}</span>)}</div>}
                      {line.lyrics ? <p className="whitespace-pre-wrap text-sm leading-7">{line.lyrics}</p> : (!lineChords.length && <p className="text-xs italic text-mute">No lyrics or chords detected on this line.</p>)}
                    </div>
                  })}
                </div>
              ))}
              {!detectedSections.length && <p className="text-sm text-mute">Jam Jam returned no song sections.</p>}
            </div>
            <details className="mt-5">
              <summary className="cursor-pointer text-xs text-mute">View raw Jam Jam data</summary>
              <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-ink p-4 text-xs leading-5">{JSON.stringify(result, null, 2)}</pre>
            </details>
          </section>}
          <Link to="/app/songs" className="block text-center text-sm text-mute hover:text-stage">Back to song library</Link>
        </aside>
      </form>
    </div>
  )
}
