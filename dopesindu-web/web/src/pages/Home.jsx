import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, AudioLines, Guitar, ListMusic, Radio, QrCode, Users, Sparkles } from 'lucide-react'
import { supabase } from '../lib/supabase.js'

const fallback = {
  name: 'DopeSindu',
  tagline: 'The music stays together.',
  intro: 'A shared music workspace for the band — keep songs, chords, lyrics and live performances in sync.'
}

const features = [
  { icon: Guitar, title: 'Song library', detail: 'Keep every song, lyric and chord arrangement organised in one place.' },
  { icon: ListMusic, title: 'Setlists', detail: 'Build the running order for rehearsals, gigs and live sessions.' },
  { icon: Radio, title: 'Live stage', detail: 'Share the current song and performance changes with connected members.' },
  { icon: QrCode, title: 'Audience view', detail: 'Let the audience follow public lyrics and what is coming up next.' },
  { icon: Sparkles, title: 'Chord assistant', detail: 'Use the AI chord workflow to help prepare songs for the band.' },
  { icon: Users, title: 'Band workspace', detail: 'Manage member profiles, instruments and access in one place.' },
]

export default function Home() {
  const [band, setBand] = useState(fallback)
  const [members, setMembers] = useState([])

  useEffect(() => {
    if (!supabase) return
    supabase.from('band_profile').select('*').single().then(({ data }) => {
      if (data) setBand({ ...fallback, ...data, name: data.name || 'DopeSindu' })
    })
    supabase.from('profiles')
      .select('id,display_name,instrument,bio,photo_url')
      .in('role', ['member', 'admin'])
      .order('display_name')
      .then(({ data }) => setMembers(data || []))
  }, [])

  return (
    <main className="min-h-screen overflow-hidden bg-ink">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" className="flex items-center gap-3">
          <img src="/dopesindu-mark.svg" alt="DopeSindu logo" className="h-12 w-12 rounded-xl object-contain" />
          <span className="font-display text-lg font-extrabold tracking-[.12em]">DOPE SINDU</span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-4">
          <a href="#features" className="hidden px-3 py-2 text-sm text-mute hover:text-white sm:block">Features</a>
          <a href="#band" className="hidden px-3 py-2 text-sm text-mute hover:text-white sm:block">The band</a>
          <Link to="/live" className="rounded-full border border-line px-4 py-2.5 text-xs font-semibold text-white hover:bg-raised sm:text-sm">Audience view</Link>
          <Link to="/login" className="rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#10131a] hover:bg-white/85 sm:text-sm">Sign in</Link>
        </nav>
      </header>

      <section className="relative mx-auto max-w-7xl px-5 pb-24 pt-16 sm:px-8 sm:pt-24 lg:pb-32 lg:pt-28">
        <div className="pointer-events-none absolute -right-24 top-0 h-[460px] w-[460px] rounded-full border border-white/[.045]"/>
        <div className="pointer-events-none absolute -right-8 top-16 h-[330px] w-[330px] rounded-full border border-white/[.055]"/>
        <div className="relative grid items-center gap-14 lg:grid-cols-[1.1fr_.9fr]">
          <div className="max-w-3xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-line bg-panel px-4 py-2 text-[10px] font-bold uppercase tracking-[.24em] text-mute">
              <AudioLines size={14} /> Band music workspace
            </div>
            <h1 className="font-display text-5xl font-extrabold leading-[1.04] tracking-[-.055em] sm:text-7xl lg:text-[5.5rem]">
              Every song.<br/><span className="text-white/45">Every member.</span><br/>One rhythm.
            </h1>
            <p className="mt-7 max-w-xl text-base leading-8 text-mute sm:text-lg">{band.tagline || fallback.tagline} {band.intro || fallback.intro}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/login" className="inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-bold text-[#10131a] transition hover:-translate-y-0.5 hover:bg-white/90">
                Enter workspace <ArrowRight size={17}/>
              </Link>
              <a href="#features" className="rounded-full border border-line px-7 py-4 text-sm font-semibold text-white hover:bg-panel">Explore features</a>
            </div>
            <p className="mt-7 text-[10px] font-semibold uppercase tracking-[.2em] text-mute/70">Chords · Lyrics · Setlists · Live sync</p>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-8 rounded-full bg-white/[.055] blur-3xl"/>
            <div className="relative rounded-[2rem] border border-white/10 bg-gradient-to-br from-[#202633] to-[#10141d] p-6 shadow-2xl shadow-black/50 sm:p-8">
              <div className="flex items-center justify-between border-b border-white/10 pb-5">
                <div><p className="text-[10px] font-bold uppercase tracking-[.22em] text-mute">Now playing</p><p className="mt-1 font-display text-lg font-bold">Live session</p></div>
                <span className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-semibold text-white/80"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white"/> READY</span>
              </div>
              <div className="py-10 text-center">
                <img src="/dopesindu-mark.svg" alt="" className="mx-auto h-36 w-36 object-contain opacity-95 sm:h-44 sm:w-44"/>
                <p className="mt-5 font-display text-2xl font-extrabold tracking-[.16em]">DOPE SINDU</p>
                <p className="mt-2 text-xs text-mute">Your band. Your sound. In sync.</p>
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-5">
                {[['SONGS','Library'],['SETS','Setlists'],['LIVE','Stage']].map(([a,b]) => <div key={a} className="rounded-xl bg-black/20 px-3 py-3 text-center"><p className="text-[9px] font-bold tracking-[.18em] text-mute">{a}</p><p className="mt-1 text-xs font-semibold">{b}</p></div>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-line bg-[#0e1118] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[.25em] text-mute">Built for the stage</p><h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl">Everything the band needs.<br/><span className="text-white/40">Nothing in the way.</span></h2></div>
          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({icon:Icon,title,detail},i) => <article key={title} className="rounded-2xl border border-line bg-panel/70 p-6 transition hover:-translate-y-1 hover:border-white/25">
              <div className="mb-8 flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[.045]"><Icon size={20}/></div>
              <p className="mb-2 text-[9px] font-bold tracking-[.22em] text-mute">0{i+1}</p><h3 className="font-display text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-mute">{detail}</p>
            </article>)}
          </div>
        </div>
      </section>

      <section id="band" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-mute">The lineup</p><h2 className="mt-3 font-display text-3xl font-bold sm:text-5xl">Meet the band.</h2></div>
          <p className="max-w-md text-sm leading-6 text-mute">The musicians behind the sound. Member profiles appear here when the band workspace is configured.</p>
        </div>
        {members.length ? <div className="mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {members.map(member => <article key={member.id} className="overflow-hidden rounded-2xl border border-line bg-panel">
            <div className="aspect-square bg-raised">{member.photo_url ? <img src={member.photo_url} alt={member.display_name} className="h-full w-full object-cover"/> : <div className="flex h-full items-center justify-center"><Users size={42} className="text-mute"/></div>}</div>
            <div className="p-5"><h3 className="font-semibold">{member.display_name}</h3>{member.instrument && <p className="mt-1 text-xs text-mute">{member.instrument}</p>}{member.bio && <p className="mt-3 text-sm leading-6 text-mute">{member.bio}</p>}</div>
          </article>)}
        </div> : <div className="mt-10 rounded-2xl border border-dashed border-line p-8 text-center text-sm text-mute">Band member profiles will appear here after the new workspace is configured.</div>}
      </section>

      <footer className="border-t border-line px-5 py-8 text-center text-xs text-mute">© {new Date().getFullYear()} DopeSindu. Made for the love of music.</footer>
    </main>
  )
}
