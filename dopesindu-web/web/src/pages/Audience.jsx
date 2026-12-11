import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Radio, Music } from 'lucide-react'

export default function Audience() {
  const { token } = useParams()
  const [live, setLive] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showNextPopup, setShowNextPopup] = useState(false)
  const nextSong = live?.upcoming?.[0] || null

  useEffect(() => {
    let mounted = true
    async function load() {
      const { data, error } = await supabase.from('live_public')
        .select('public_token,is_live,current_title,current_artist,current_sections,upcoming,updated_at')
        .eq('public_token', token).eq('is_live', true).maybeSingle()
      if (!mounted) return
      if (error) setError(error.message)
      else setLive(data)
      setLoading(false)
    }
    load()
    const channel = supabase.channel(`audience-${token}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_public' }, payload => {
        if (payload.new?.public_token === token) setLive(payload.new.is_live ? payload.new : null)
      })
      .subscribe()
    return () => { mounted = false; supabase.removeChannel(channel) }
  }, [token])

  useEffect(() => {
    if (!live?.is_live || !nextSong) {
      setShowNextPopup(false)
      return
    }
    let hideTimer
    const showPopup = () => {
      setShowNextPopup(true)
      clearTimeout(hideTimer)
      hideTimer = setTimeout(() => setShowNextPopup(false), 8000)
    }
    const interval = setInterval(showPopup, 60000)
    return () => {
      clearInterval(interval)
      clearTimeout(hideTimer)
    }
  }, [live?.is_live, nextSong?.title, nextSong?.key])

  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-white">
      <div className="mx-auto max-w-2xl">
        {live && nextSong && showNextPopup && <div role="status" aria-live="polite" className="pointer-events-none fixed right-4 top-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-stage/50 bg-panel/95 p-4 text-white shadow-2xl backdrop-blur-md">
          <p className="text-[10px] font-bold tracking-[0.2em] text-stage">UP NEXT</p>
          <p className="mt-1 truncate text-base font-bold">{nextSong.title || 'Untitled song'}</p>
          {nextSong.artist && <p className="mt-0.5 truncate text-xs text-mute">{nextSong.artist}</p>}
          <p className="mt-2 text-sm font-semibold text-stage">Key: {nextSong.key || 'Not set'}</p>
        </div>}
        <div className="flex items-center gap-2 text-stage"><Radio size={21} /><span className="text-sm font-semibold tracking-widest">VIBES · LIVE</span></div>
        {loading ? <p className="mt-10 text-mute">Connecting to the performance...</p> : error ? <p className="mt-10 text-red-400">{error}</p> : !live ? (
          <div className="mt-12 rounded-2xl border border-line bg-panel p-8 text-center"><Music size={38} className="mx-auto text-mute" /><h1 className="mt-4 text-2xl font-bold">No live performance</h1><p className="mt-2 text-mute">This performance has ended or the link is no longer active.</p></div>
        ) : (
          <>
            <section className="mt-8 rounded-2xl border border-line bg-panel p-6">
              <p className="text-xs font-semibold tracking-widest text-stage">NOW PLAYING</p>
              <h1 className="mt-4 font-display text-3xl font-bold">{live.current_title || 'Waiting for song'}</h1>
              <p className="mt-2 text-mute">{live.current_artist || ''}</p>
              <div className="mt-7 space-y-6">
                {(live.current_sections || []).map((section,index) => section.text ? <div key={index}><h2 className="mb-2 font-semibold text-stage">{section.label || section.type}</h2><pre className="whitespace-pre-wrap font-sans text-base leading-8">{section.text}</pre></div> : null)}
              </div>
            </section>
            <section className="mt-5 rounded-2xl border border-line bg-panel p-6">
              <h2 className="font-semibold">Coming up next</h2>
              {(live.upcoming || []).length ? <ol className="mt-4 space-y-3">{live.upcoming.map((song,index) => <li key={index} className="flex gap-3 text-sm"><span className="text-stage">{index + 1}.</span><span>{song.title}{song.artist ? <span className="text-mute"> — {song.artist}</span> : null}</span></li>)}</ol> : <p className="mt-3 text-sm text-mute">No more songs in the setlist.</p>}
            </section>
            <p className="mt-5 text-center text-xs text-mute">This page updates automatically when the band changes songs.</p>
          </>
        )}
      </div>
    </main>
  )
}
