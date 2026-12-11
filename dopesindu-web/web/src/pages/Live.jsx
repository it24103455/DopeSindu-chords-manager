import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Radio, Play, Square, SkipBack, SkipForward, ListMusic, ExternalLink, QrCode, Users, Search, Maximize2, Minimize2, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'

export default function Live() {
  const { user } = useAuth()
  const [setlists, setSetlists] = useState([])
  const [selectedSetlist, setSelectedSetlist] = useState('')
  const [items, setItems] = useState([])
  const [session, setSession] = useState(null)
  const [members, setMembers] = useState([])
  const [leaderId, setLeaderId] = useState('')
  const [leaderItemId, setLeaderItemId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [syncStatus, setSyncStatus] = useState('connecting')
  const [songSearch, setSongSearch] = useState('')
  const [displayMode, setDisplayMode] = useState('both')
  const [chordLyricsLayout, setChordLyricsLayout] = useState('side-by-side')
  const [lyricsWidth, setLyricsWidth] = useState(50)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [chordZoom, setChordZoom] = useState(100)
  const [showNextPopup, setShowNextPopup] = useState(false)

  const currentItemId = leaderItemId || session?.current_item_id
  const currentIndex = useMemo(
    () => items.findIndex(item => item.id === currentItemId),
    [items, currentItemId]
  )
  const currentItem = currentIndex >= 0 ? items[currentIndex] : null
  const nextItem = items[currentIndex >= 0 ? currentIndex + 1 : 0] || null
  useEffect(() => {
    if (!session?.id || !nextItem) {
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
  }, [session?.id, nextItem?.id])

  const filteredItems = useMemo(() => {
    const query = songSearch.trim().toLowerCase()
    if (!query) return items
    return items.filter(item => `${item.song?.title || ''} ${item.song?.artist || ''}`.toLowerCase().includes(query))
  }, [items, songSearch])
  const selectedLeader = members.find(member => member.id === leaderId)
  const isLeading = !!user?.id && leaderId === user.id
  const canControl = isLeading && !!session
  const audienceUrl = session?.public_token
    ? `${window.location.origin}/show/${session.public_token}`
    : ''

  async function loadItems(setlistId) {
    const { data, error } = await supabase
      .from('setlist_items')
      .select('id,position,song:songs(id,title,artist,lyrics,chords,original_key,performance_key,bpm)')
      .eq('setlist_id', setlistId)
      .order('position')
    if (error) setError(error.message)
    else setItems(data || [])
  }

  async function loadLeaderState(sessionId, selectedLeaderId) {
    if (!sessionId || !selectedLeaderId) {
      setLeaderItemId(null)
      return
    }
    const { data, error } = await supabase
      .from('live_member_states')
      .select('current_item_id')
      .eq('session_id', sessionId)
      .eq('leader_id', selectedLeaderId)
      .maybeSingle()
    if (error) setError(error.message)
    setLeaderItemId(data?.current_item_id || null)
  }

  async function loadAll() {
    setLoading(true)
    setError('')
    const [sets, active, people, preference] = await Promise.all([
      supabase.from('setlists').select('*').order('event_date', { ascending: true }),
      supabase.from('live_sessions').select('*').eq('is_live', true).maybeSingle(),
      supabase.from('profiles').select('id,display_name,instrument,role').in('role', ['member', 'admin']).order('display_name'),
      user?.id
        ? supabase.from('member_sync_preferences').select('leader_id').eq('user_id', user.id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ])
    const problem = sets.error || active.error || people.error || preference.error
    if (problem) {
      setError(problem.message)
      setLoading(false)
      return
    }
    const approved = people.data || []
    setSetlists(sets.data || [])
    setMembers(approved)
    let chosenLeader = preference.data?.leader_id || user?.id || ''
    if (!approved.some(member => member.id === chosenLeader)) chosenLeader = user?.id || approved[0]?.id || ''
    setLeaderId(chosenLeader)

    if (user?.id && !preference.data && chosenLeader) {
      const { error: saveError } = await supabase.from('member_sync_preferences')
        .upsert({ user_id: user.id, leader_id: chosenLeader }, { onConflict: 'user_id' })
      if (saveError) setError(saveError.message)
    }

    if (active.data) {
      setSession(active.data)
      setSelectedSetlist(active.data.setlist_id)
      await loadItems(active.data.setlist_id)
      await loadLeaderState(active.data.id, chosenLeader)
    } else {
      setSession(null)
      setLeaderItemId(null)
    }
    setLoading(false)
  }

  useEffect(() => {
    if (user?.id) loadAll()
  }, [user?.id])

  useEffect(() => {
    if (!session?.id || !leaderId) return
    loadLeaderState(session.id, leaderId)
    const channel = supabase.channel(`vibes-member-state-${session.id}-${leaderId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'live_member_states',
        filter: `leader_id=eq.${leaderId}`,
      }, payload => {
        const row = payload.new
        if (row?.session_id === session.id) setLeaderItemId(row.current_item_id || null)
        else loadLeaderState(session.id, leaderId)
      })
      .subscribe(status => {
        if (status === 'SUBSCRIBED') setSyncStatus('connected')
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setSyncStatus('reconnecting')
        else setSyncStatus('connecting')
      })
    return () => { supabase.removeChannel(channel) }
  }, [session?.id, leaderId])

  // Keep the live lyrics and chord sheet fresh when anyone edits a song.
  // The songs table is already included in the Supabase Realtime publication.
  useEffect(() => {
    if (!session?.setlist_id) return

    const channel = supabase.channel(`vibes-live-song-content-${session.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'songs',
      }, () => {
        loadItems(session.setlist_id)
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [session?.id, session?.setlist_id])

  useEffect(() => {
    const channel = supabase.channel('vibes-live-session-status')
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'live_sessions',
      }, async () => {
        const { data } = await supabase.from('live_sessions').select('*').eq('is_live', true).maybeSingle()
        if (!data) {
          setSession(null)
          setItems([])
          setLeaderItemId(null)
        } else {
          setSession(data)
          setSelectedSetlist(data.setlist_id)
          await loadItems(data.setlist_id)
          await loadLeaderState(data.id, leaderId)
        }
      })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [leaderId])

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
      else await document.exitFullscreen()
    } catch { setError('Fullscreen is not available in this browser.') }
  }

  useEffect(() => {
    const updateFullscreen = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', updateFullscreen)
    return () => document.removeEventListener('fullscreenchange', updateFullscreen)
  }, [])

  async function chooseLeader(nextLeaderId) {
    if (!user?.id || !nextLeaderId) return
    setLeaderId(nextLeaderId)
    setLeaderItemId(null)
    const { error } = await supabase.from('member_sync_preferences').upsert(
      { user_id: user.id, leader_id: nextLeaderId, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    if (error) setError(error.message)
    if (session) await loadLeaderState(session.id, nextLeaderId)
  }

  async function startLive() {
    if (!selectedSetlist) { setError('Choose a setlist first.'); return }
    if (!user?.id) { setError('Please sign in again.'); return }
    setBusy(true)
    setError('')
    const { data: rows, error: itemsError } = await supabase
      .from('setlist_items').select('id').eq('setlist_id', selectedSetlist).order('position')
    if (itemsError) { setError(itemsError.message); setBusy(false); return }
    if (!rows?.length) { setError('Add at least one song to this setlist before starting.'); setBusy(false); return }
    const { data, error } = await supabase.from('live_sessions').insert({
      setlist_id: selectedSetlist,
      current_item_id: rows[0].id,
      is_live: true,
    }).select().single()
    if (error) setError(error.message)
    else {
      setSession(data)
      await loadItems(selectedSetlist)
      if (leaderId === user.id) {
        const { error: stateError } = await supabase.from('live_member_states').upsert({
          session_id: data.id, leader_id: user.id, current_item_id: rows[0].id,
        }, { onConflict: 'session_id,leader_id' })
        if (stateError) setError(stateError.message)
        else setLeaderItemId(rows[0].id)
      }
    }
    setBusy(false)
  }

  async function goToSong(index) {
    if (!session || !canControl || index < 0 || index >= items.length || busy) return
    setBusy(true)
    setError('')
    const nextItemId = items[index].id
    const { error: stateError } = await supabase.from('live_member_states').upsert({
      session_id: session.id,
      leader_id: user.id,
      current_item_id: nextItemId,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'session_id,leader_id' })
    if (stateError) setError(stateError.message)
    else {
      setLeaderItemId(nextItemId)
      // The audience QR follows the member who started the performance.
      if (session.updated_by === user.id) {
        const { error: publicError } = await supabase.from('live_sessions')
          .update({ current_item_id: nextItemId, updated_at: new Date().toISOString() })
          .eq('id', session.id)
        if (publicError) setError(publicError.message)
        else setSession({ ...session, current_item_id: nextItemId })
      }
    }
    setBusy(false)
  }

  async function stopLive() {
    if (!session || !window.confirm('End this live performance?')) return
    setBusy(true)
    const { error } = await supabase.from('live_sessions')
      .update({ is_live: false, ended_at: new Date().toISOString() })
      .eq('id', session.id)
    if (error) setError(error.message)
    else setSession(null)
    setBusy(false)
  }

  const lyricSections = currentItem?.song?.lyrics || []
  const chordSections = currentItem?.song?.chords || []

  return (
    <div className={isFullscreen ? "fixed inset-0 z-[9999] h-screen w-screen overflow-y-auto bg-ink px-4 py-4 sm:px-6" : "mx-auto max-w-6xl px-5 pb-12"}>
      {!isFullscreen && <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-stage"><Radio size={22} /><span className="text-sm font-semibold">PERFORMANCE CONTROL</span></div>
          <h1 className="mt-3 font-display text-3xl font-bold">Live performance</h1>
          <p className="mt-2 text-sm text-mute">Choose a member to follow. Each member can lead their own song stream.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-2 text-xs font-semibold ${syncStatus === 'connected' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'}`}>● {syncStatus === 'connected' ? 'SYNC CONNECTED' : syncStatus === 'reconnecting' ? 'RECONNECTING...' : 'CONNECTING...'}</span>
          {session && <span className="rounded-full bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-400">● LIVE NOW</span>}
        </div>
      </div>}

      {error && <div className="mt-5 rounded-xl bg-red-500/10 p-4 text-sm text-red-400">{error}</div>}
      {session && nextItem && showNextPopup && <div role="status" aria-live="polite" className="pointer-events-none fixed right-4 top-4 z-[10000] w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-stage/50 bg-panel/95 p-4 shadow-2xl backdrop-blur-md">
        <p className="text-[10px] font-bold tracking-[0.2em] text-stage">UP NEXT</p>
        <p className="mt-1 truncate text-base font-bold text-white">{nextItem.song?.title || 'Untitled song'}</p>
        {nextItem.song?.artist && <p className="mt-0.5 truncate text-xs text-mute">{nextItem.song.artist}</p>}
        <p className="mt-2 text-sm font-semibold text-stage">Key: {nextItem.song?.performance_key || nextItem.song?.original_key || 'Not set'}</p>
      </div>}
      {loading ? <p className="mt-8 text-mute">Loading live performance...</p> : (
        <>
          {!isFullscreen && <div className="mt-7 max-w-xl rounded-2xl border border-line bg-panel p-5">
            <label className="flex items-center gap-2 text-sm font-semibold"><Users size={17} className="text-stage" /> Live sync leader</label>
            <select value={leaderId} onChange={e => chooseLeader(e.target.value)} className="mt-3 w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-stage">
              {members.map(member => <option key={member.id} value={member.id}>{member.display_name}{member.id === user?.id ? ' (You)' : member.instrument ? ` — ${member.instrument}` : ''}</option>)}
            </select>
            <p className="mt-2 text-sm text-mute">{isLeading ? 'You are leading your own sync channel. Your song changes will update members following you.' : `Following ${selectedLeader?.display_name || 'selected member'}. Your song display updates when they change songs.`}</p>
          </div>}

          {!session ? (
            <div className="mt-6 max-w-xl rounded-2xl border border-line bg-panel p-6">
              <h2 className="text-xl font-semibold">Start a performance</h2>
              <p className="mt-2 text-sm text-mute">Choose a setlist. The first song will become the starting song for the live session.</p>
              <select value={selectedSetlist} onChange={e => setSelectedSetlist(e.target.value)} className="mt-5 w-full rounded-xl border border-line bg-ink px-4 py-3 outline-none focus:border-stage">
                <option value="">Choose a setlist...</option>
                {setlists.map(set => <option key={set.id} value={set.id}>{set.name}{set.event_date ? ` — ${set.event_date}` : ''}</option>)}
              </select>
              <button onClick={startLive} disabled={!selectedSetlist || busy || !isLeading} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-stage px-5 py-3 font-semibold text-black disabled:opacity-40"><Play size={18} />{busy ? 'Starting...' : 'Start live performance'}</button>
              {!isLeading && <p className="mt-2 text-xs text-mute">Select yourself as leader to start and control a performance.</p>}
            </div>
          ) : (
            <div className={isFullscreen ? "mx-auto mt-2 block min-h-[calc(100vh-1rem)] w-full max-w-[1800px]" : "mt-6 grid gap-5 lg:grid-cols-[1.3fr_0.7fr]"}>
              <section className={isFullscreen ? "min-h-[calc(100vh-2rem)] w-full rounded-2xl border border-line bg-panel px-5 py-5 sm:px-10 sm:py-7" : "rounded-2xl border border-line bg-panel p-6"}>
                {!isFullscreen && <div className="mb-5 rounded-xl border border-line bg-ink/50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-semibold"><Search size={16} className="text-stage" /> Find a song in this setlist</h3>
                    <span className="text-xs text-mute">{filteredItems.length} of {items.length} songs</span>
                  </div>
                  <div className="relative mt-3">
                    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
                    <input type="search" value={songSearch} onChange={event => setSongSearch(event.target.value)} placeholder="Search song or artist..." aria-label="Search setlist songs from top" className="w-full rounded-xl border border-line bg-ink py-3 pl-10 pr-4 text-sm outline-none focus:border-stage" />
                  </div>
                  <div className="mt-3 flex max-h-36 flex-wrap gap-2 overflow-y-auto">
                    {filteredItems.length ? filteredItems.map(item => {
                      const index = items.findIndex(row => row.id === item.id)
                      return <button key={item.id} type="button" onClick={() => goToSong(index)} disabled={!canControl || busy} className={`max-w-full rounded-lg border px-3 py-2 text-left text-xs disabled:opacity-50 ${index === currentIndex ? 'border-stage bg-stage/10 text-stage' : 'border-line bg-panel text-mute'}`}>
                        <span className="font-semibold">{index + 1}. {item.song?.title || 'Untitled song'}</span>
                        {item.song?.performance_key || item.song?.original_key ? <span className="ml-2 opacity-80">· {item.song.performance_key || item.song.original_key}</span> : null}
                      </button>
                    }) : <p className="text-xs text-mute">No songs match "{songSearch}".</p>}
                  </div>
                </div>}
                {!isFullscreen && <div className="mb-5 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-stage/40 bg-stage/5 p-3">
                    <p className="text-[10px] font-bold tracking-widest text-stage">NOW PLAYING</p>
                    <p className="mt-1 truncate font-semibold">{currentItem?.song?.title || 'Waiting for leader...'}</p>
                    <p className="mt-0.5 truncate text-xs text-mute">{currentItem?.song?.artist || 'Current song'}</p>
                  </div>
                  <div className="rounded-xl border border-line bg-ink/50 p-3">
                    <p className="text-[10px] font-bold tracking-widest text-mute">UP NEXT</p>
                    <p className="mt-1 truncate font-semibold">{nextItem?.song?.title || (currentIndex >= 0 && currentIndex === items.length - 1 ? 'Setlist complete' : 'No upcoming song')}</p>
                    <p className="mt-0.5 truncate text-xs text-mute">{nextItem ? (nextItem.song?.performance_key || nextItem.song?.original_key || 'Key not set') : 'Next in setlist'}</p>
                  </div>
                </div>}
                {!isFullscreen && nextItem && <div className="mb-5 flex justify-end">
                  <div className="flex items-center gap-3 rounded-xl border border-stage/40 bg-stage/10 px-4 py-3 shadow-[0_0_18px_rgba(220,50,80,0.12)]">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold tracking-[0.18em] text-stage">UP NEXT</p>
                      <p className="mt-1 max-w-[15rem] truncate text-sm font-semibold">{nextItem.song?.title || 'Untitled song'}</p>
                      {nextItem.song?.artist && <p className="mt-0.5 max-w-[15rem] truncate text-xs text-mute">{nextItem.song.artist}</p>}
                    </div>
                    <div className="shrink-0 rounded-lg border border-stage/30 bg-ink px-3 py-2 text-center">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-mute">Key</p>
                      <p className="text-xl font-bold text-stage">{nextItem.song?.performance_key || nextItem.song?.original_key || '—'}</p>
                    </div>
                  </div>
                </div>}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold tracking-widest text-stage">NOW PLAYING · {currentIndex + 1} / {items.length}</p>
                    {isFullscreen && <p className="mt-2 text-xs text-mute">{selectedLeader?.display_name || 'Live sync leader'} · {syncStatus === 'connected' ? 'SYNC CONNECTED' : 'SYNC RECONNECTING'}</p>}
                  </div>
                  <button onClick={toggleFullscreen} className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-semibold hover:border-stage">
                    {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}{isFullscreen ? 'Exit full screen' : 'Full screen'}
                  </button>
                </div>
                <h2 className={isFullscreen ? "mt-5 font-display text-4xl font-bold sm:text-6xl" : "mt-4 font-display text-3xl font-bold"}>{currentItem?.song?.title || 'Waiting for leader...'}</h2>
                <p className={isFullscreen ? "mt-3 text-lg text-mute sm:text-2xl" : "mt-2 text-mute"}>{currentItem?.song?.artist || (leaderItemId ? 'Unknown artist' : 'This leader has not selected a song yet.')}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <button onClick={() => goToSong(currentIndex - 1)} disabled={!canControl || busy || currentIndex <= 0} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-line px-4 py-3 font-semibold disabled:opacity-30"><SkipBack size={19} /> Previous</button>
                  <button onClick={() => goToSong(currentIndex + 1)} disabled={!canControl || busy || currentIndex < 0 || currentIndex >= items.length - 1} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-stage px-4 py-3 font-semibold text-black disabled:opacity-30">Next <SkipForward size={19} /></button>
                </div>
                {!canControl && <p className="mt-3 text-xs text-mute">You are following {selectedLeader?.display_name || 'another member'}. Select yourself above to control your own stream.</p>}

                <div className="mt-7 flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-sm font-semibold text-mute">Display:</span>
                  {[['chords','Chords only'],['both','Lyrics + chords'],['lyrics','Lyrics only']].map(([value,label]) => (
                    <button key={value} onClick={() => setDisplayMode(value)} className={`rounded-lg border px-3 py-2 text-sm font-semibold ${displayMode === value ? 'border-stage bg-stage/10 text-stage' : 'border-line text-mute hover:border-stage'}`}>{label}</button>
                  ))}
                </div>
                {displayMode === 'both' && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-ink/50 p-3">
                  <span className="text-sm font-semibold text-mute">Lyrics and chords layout</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setChordLyricsLayout('side-by-side')} aria-pressed={chordLyricsLayout === 'side-by-side'} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${chordLyricsLayout === 'side-by-side' ? 'border-stage bg-stage/10 text-stage' : 'border-line text-mute'}`}>Side by side</button>
                    <button type="button" onClick={() => setChordLyricsLayout('stacked')} aria-pressed={chordLyricsLayout === 'stacked'} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${chordLyricsLayout === 'stacked' ? 'border-stage bg-stage/10 text-stage' : 'border-line text-mute'}`}>Stacked</button>
                  </div>
                </div>}
                {displayMode === 'both' && chordLyricsLayout === 'side-by-side' && <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-ink/40 px-3 py-3">
                  <span className="text-xs font-semibold text-mute">Column width</span>
                  <span className="text-xs text-mute">Lyrics {lyricsWidth}%</span>
                  <input type="range" min="25" max="75" step="5" value={lyricsWidth} onChange={event => setLyricsWidth(Number(event.target.value))} aria-label="Adjust lyrics column width" className="min-w-0 flex-1 accent-stage" />
                  <span className="text-xs text-mute">Chords {100 - lyricsWidth}%</span>
                  <button type="button" onClick={() => setLyricsWidth(50)} className="rounded-lg border border-line px-2 py-1 text-xs text-mute">Reset</button>
                </div>}
                <div className={`mt-7 grid min-w-0 gap-6 ${displayMode === 'both' ? (chordLyricsLayout === 'side-by-side' ? 'grid-cols-2' : 'grid-cols-1') : 'grid-cols-1'} ${isFullscreen ? 'min-h-[calc(100vh-19rem)]' : ''}`} style={displayMode === 'both' && chordLyricsLayout === 'side-by-side' ? { gridTemplateColumns: `${lyricsWidth}fr ${100 - lyricsWidth}fr` } : undefined}>
                  {displayMode !== 'chords' && <div className={displayMode === 'both' && chordLyricsLayout === 'side-by-side' ? 'max-h-[70vh] min-h-0 overflow-y-auto overscroll-y-contain pr-2' : ''}><h3 className="mb-3 text-lg font-semibold text-stage sm:text-xl">Lyrics</h3>
                    {lyricSections.length ? lyricSections.map((section,i) => <div key={i} className="mb-5"><p className="mb-2 text-sm font-semibold">{section.label || section.type}</p><pre className={isFullscreen ? "whitespace-pre-wrap font-sans text-lg leading-9 sm:text-2xl sm:leading-[2.5rem]" : "whitespace-pre-wrap font-sans text-sm leading-7"}>{section.text}</pre></div>) : <p className="text-sm text-mute">No lyrics for this song.</p>}
                  </div>}
                  {displayMode !== 'lyrics' && <div className={displayMode === 'both' && chordLyricsLayout === 'side-by-side' ? 'min-w-0 max-h-[70vh] min-h-0 overflow-y-auto overscroll-y-contain pr-2' : 'min-w-0'}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-lg font-semibold text-stage sm:text-xl">Chords</h3>
                      <div className="flex items-center gap-2 rounded-xl border border-line bg-ink p-1" aria-label="Chord zoom controls">
                        <button type="button" onClick={() => setChordZoom(value => Math.max(60, value - 10))} disabled={chordZoom <= 60} title="Zoom out" aria-label="Zoom out chords" className="rounded-lg p-2 text-mute hover:bg-raised hover:text-white disabled:opacity-30"><ZoomOut size={17}/></button>
                        <span className="min-w-12 text-center text-xs font-semibold tabular-nums">{chordZoom}%</span>
                        <button type="button" onClick={() => setChordZoom(value => Math.min(180, value + 10))} disabled={chordZoom >= 180} title="Zoom in" aria-label="Zoom in chords" className="rounded-lg p-2 text-mute hover:bg-raised hover:text-white disabled:opacity-30"><ZoomIn size={17}/></button>
                        <button type="button" onClick={() => setChordZoom(100)} title="Reset zoom" aria-label="Reset chord zoom" className="rounded-lg p-2 text-mute hover:bg-raised hover:text-white"><RotateCcw size={15}/></button>
                      </div>
                    </div>
                    {chordSections.length ? (
                      <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-3">
                        {chordSections.map((section,i) => <div key={i} className="min-w-0 rounded-xl border border-line bg-ink/70 p-3">
                          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stage">{section.label || section.type}</p>
                          <pre
                            style={{
                              fontSize: `clamp(${(isFullscreen ? 0.85 : 0.7) * chordZoom / 100}rem, ${(isFullscreen ? 2.1 : 1.5) * chordZoom / 100}vw, ${(isFullscreen ? 1.8 : 1.15) * chordZoom / 100}rem)`,
                              lineHeight: 1.65,
                            }}
                            className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] font-mono text-white"
                          >{section.text}</pre>
                        </div>)}
                      </div>
                    ) : <p className="text-sm text-mute">No chords for this song.</p>}
                  </div>}
                </div>
              </section>

              <aside className={isFullscreen ? "hidden" : "space-y-5"}>
                <section className="rounded-2xl border border-line bg-panel p-5">
                  <h3 className="flex items-center gap-2 font-semibold"><ListMusic size={18} /> Setlist songs</h3>
                  <div className="relative mt-4">
                    <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
                    <input
                      type="search"
                      value={songSearch}
                      onChange={event => setSongSearch(event.target.value)}
                      placeholder="Search this setlist by song or artist..."
                      aria-label="Search setlist songs"
                      className="w-full rounded-xl border border-line bg-ink py-3 pl-10 pr-4 text-sm outline-none focus:border-stage"
                    />
                  </div>
                  <p className="mt-2 text-xs text-mute">{filteredItems.length} of {items.length} songs</p>
                  <div className="mt-3 max-h-[28rem] space-y-2 overflow-y-auto">
                    {filteredItems.length ? filteredItems.map(item => {
                      const index = items.findIndex(setlistItem => setlistItem.id === item.id)
                      return <button key={item.id} onClick={() => goToSong(index)} disabled={!canControl || busy} className={`w-full rounded-xl border p-3 text-left ${index === currentIndex ? 'border-stage bg-stage/10' : 'border-line bg-ink'} disabled:opacity-60`}>
                        <span className="mr-3 text-xs text-mute">{index + 1}.</span>
                        <span className={index === currentIndex ? 'font-semibold text-stage' : 'text-sm'}>{item.song?.title || 'Untitled song'}</span>
                        {item.song?.artist && <span className="mt-1 block pl-6 text-xs text-mute">{item.song.artist}</span>}
                      </button>
                    }) : <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-mute">No songs match "{songSearch}".</p>}
                  </div>
                  {songSearch && <button onClick={() => setSongSearch('')} className="mt-3 text-xs font-semibold text-stage hover:underline">Clear search</button>}
                </section>
                <section className="rounded-2xl border border-line bg-panel p-5">
                  <h3 className="flex items-center gap-2 font-semibold"><QrCode size={18} /> Audience QR code</h3>
                  <p className="mt-2 text-sm text-mute">The audience follows the member who started this live performance.</p>
                  <div className="mt-4 flex justify-center rounded-xl bg-white p-4">
                    <QRCodeSVG value={audienceUrl} size={220} level="H" includeMargin />
                  </div>
                  <a href={audienceUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 break-all text-sm text-stage hover:underline"><ExternalLink size={15} /> Open audience page</a>
                  <p className="mt-2 break-all text-xs text-mute">{audienceUrl}</p>
                  <p className="mt-3 text-xs text-mute">The QR code works when this website is opened from a public or network-accessible address. A localhost address only works on this computer.</p>
                </section>
                <button onClick={stopLive} disabled={busy || session.updated_by !== user?.id} className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 px-4 py-3 font-semibold text-red-400 hover:bg-red-500/10 disabled:opacity-40"><Square size={17} /> End performance</button>
                {session.updated_by !== user?.id && <p className="text-xs text-mute">Only the member who started the live performance can end it.</p>}
              </aside>
            </div>
          )}
        </>
      )}
    </div>
  )
}
