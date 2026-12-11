import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, Mail, Phone, UserRound, Zap } from 'lucide-react'
import { supabase } from '../lib/supabase.js'

const fallback = {
  name: 'Vibes',
  tagline: 'Live music that moves the room',
  intro: 'Replace this with a short introduction about Vibes.',
}

const groupPhoto = 'https://ybvaqpsblvikwghszfon.supabase.co/storage/v1/object/public/band-media/member-photos/31c3bb61-d11b-4cc6-b91f-7e8c8bab97d2/ChatGPT%20Image%20Dec%203,%202026,%2002_52_40%20AM.webp'

export default function Home() {
  const [b, setB] = useState(fallback)
  const [members, setMembers] = useState([])

  useEffect(() => {
    if (!supabase) return
    supabase.from('band_profile').select('*').single().then(({ data }) => data && setB(data))
    supabase.from('profiles')
      .select('id,display_name,instrument,bio,photo_url')
      .in('role', ['member', 'admin'])
      .order('display_name')
      .then(({ data }) => setMembers(data || []))
  }, [])

  const scrollToContact = () => document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })

  return (
    <main className="vibes-home min-h-screen overflow-hidden">
      <style>{`
        @keyframes vibes-rise { from { opacity: 0; transform: translateY(26px) } to { opacity: 1; transform: translateY(0) } }
        @keyframes vibes-pulse { 0%,100% { opacity:.45; transform:scale(.94) } 50% { opacity:.85; transform:scale(1.06) } }
        @keyframes vibes-drift { 0%,100% { transform:translate3d(0,0,0) } 50% { transform:translate3d(18px,-14px,0) } }
        @keyframes vibes-scan { from { background-position:0 0 } to { background-position:0 80px } }
        .vibes-home { background-image: radial-gradient(ellipse at 50% -15%,rgba(190,15,45,.24),transparent 55%), linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px); background-size:auto,48px 48px,48px 48px; }
        .vibes-enter { animation:vibes-rise .8s both; }
        .vibes-glow { animation:vibes-pulse 5s ease-in-out infinite; }
        .vibes-drift { animation:vibes-drift 8s ease-in-out infinite; }
        .vibes-button { transition:transform .2s ease,box-shadow .2s ease,background .2s ease,border-color .2s ease; -webkit-tap-highlight-color:transparent; }
        .vibes-button:hover { transform:translateY(-3px) scale(1.035); box-shadow:0 0 0 1px rgba(255,70,100,.5),0 0 16px rgba(230,25,65,.48),0 12px 35px rgba(210,20,55,.3); border-color:rgba(255,75,105,.75); }
        .vibes-button:active { transform:scale(.96); box-shadow:0 0 0 5px rgba(220,30,60,.16); }
        .vibes-card { transition:transform .28s ease,border-color .28s ease,box-shadow .28s ease; }
        .vibes-card:hover { transform:translateY(-7px); border-color:rgba(236,55,85,.65); box-shadow:0 18px 45px rgba(0,0,0,.35); }
        .vibes-photo { transition:transform .8s cubic-bezier(.2,.8,.2,1),filter .5s ease; }
        .vibes-photo-wrap:hover .vibes-photo { transform:scale(1.035); filter:saturate(1.12); }
        @media (prefers-reduced-motion: reduce) { *,*::before,*::after { animation-duration:.01ms !important; animation-iteration-count:1 !important; scroll-behavior:auto !important; transition-duration:.01ms !important; } }
      `}</style>

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <a href="#" className="flex items-center gap-3 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-stage">
          <img src="/vibes-badge.svg" alt="Vibes Music" className="h-11 w-11 rounded-xl object-cover ring-1 ring-white/15" />
          <span className="font-display text-xl font-bold tracking-wide">{b.name}<span className="text-stage">.</span></span>
        </a>
        <nav className="flex items-center gap-2 text-sm">
          <a href="#band" className="vibes-button hidden rounded-full px-4 py-2 text-mute hover:text-white sm:inline-flex">The band</a>
          <Link to="/live" className="vibes-button rounded-full border border-white/10 bg-white/5 px-4 py-2 font-semibold hover:border-stage hover:bg-stage/10">Live lyrics <ArrowUpRight className="ml-1 inline" size={15} /></Link>
          <Link to="/login" className="vibes-button rounded-full bg-stage px-4 py-2 font-semibold text-black hover:brightness-110">Login</Link>
        </nav>
      </header>

      <section className="relative isolate">
        <div className="vibes-glow pointer-events-none absolute -top-20 left-1/2 -z-10 h-80 w-80 -translate-x-1/2 rounded-full bg-red-700/20 blur-[100px]" />
        <div className="vibes-drift pointer-events-none absolute right-[8%] top-20 -z-10 h-28 w-28 rounded-full border border-stage/20" />
        <div className="mx-auto max-w-6xl px-5 pb-20 pt-20 md:pb-32 md:pt-32">
          <div className="vibes-enter max-w-4xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-stage/30 bg-stage/10 px-4 py-2 text-xs font-semibold uppercase tracking-[.22em] text-stage">
              <Zap size={14} /> Live music experience
            </div>
            <h1 className="font-display text-6xl font-black uppercase leading-[.92] tracking-tight sm:text-7xl md:text-9xl">
              {b.name}<span className="text-stage">.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-xl leading-relaxed text-white/70 md:text-2xl">{b.tagline}</p>
            <div className="mt-10 flex flex-wrap gap-4">
              <button onClick={scrollToContact} className="vibes-button inline-flex items-center gap-2 rounded-full bg-stage px-7 py-4 font-bold text-black">
                Book the band <ArrowUpRight size={18} />
              </button>
              <Link to="/live" className="vibes-button inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[.04] px-7 py-4 font-semibold text-white hover:border-stage">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> Explore live lyrics
              </Link>
            </div>
          </div>
          <a href="#about" className="vibes-button mt-16 inline-flex items-center gap-2 text-xs uppercase tracking-[.2em] text-mute hover:text-white">
            Discover Vibes <ArrowDown size={15} />
          </a>
        </div>
      </section>

      <section id="about" className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-[.7fr_1.3fr] md:py-24">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.25em] text-stage">Who we are</p>
          <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">More than music.</h2>
        </div>
        <p className="max-w-3xl text-lg leading-8 text-white/65">{b.intro}</p>
      </section>

      <section id="band" className="mx-auto max-w-6xl px-5 py-14 md:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.25em] text-stage">The people behind the music</p>
            <h2 className="mt-3 font-display text-4xl font-extrabold md:text-6xl">Meet VIBES<span className="text-stage">.</span></h2>
            <p className="mt-3 text-mute">One band. One sound. Unforgettable live music.</p>
          </div>
          <span className="rounded-full border border-white/10 px-4 py-2 text-xs uppercase tracking-widest text-mute">Official band photo</span>
        </div>
        <div className="vibes-photo-wrap group relative overflow-hidden rounded-3xl border border-white/10 bg-panel shadow-2xl shadow-red-950/30">
          <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-black/30 via-transparent to-white/[.04]" />
          <img src={groupPhoto} alt="The VIBES band members together" className="vibes-photo block h-auto w-full object-cover" loading="lazy" />
          <div className="pointer-events-none absolute bottom-0 left-0 z-[2] p-5 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[.3em] text-white/80">Together on stage</p>
            <p className="mt-1 font-display text-2xl font-bold text-white sm:text-4xl">This is VIBES.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 md:py-20">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[.25em] text-stage">The lineup</p>
          <h2 className="mt-3 font-display text-3xl font-bold md:text-4xl">Meet the musicians</h2>
          <p className="mt-2 text-mute">Get to know the people behind the sound.</p>
        </div>
        {members.length ? (
          <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {members.map((member, index) => (
              <article key={member.id} className="vibes-card overflow-hidden rounded-2xl border border-white/10 bg-white/[.035]" style={{ animationDelay: `${index * 90}ms` }}>
                <div className="aspect-square overflow-hidden bg-raised">
                  {member.photo_url
                    ? <img src={member.photo_url} alt={member.display_name} loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                    : <div className="flex h-full items-center justify-center"><UserRound size={58} className="text-mute" /></div>}
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-bold">{member.display_name}</h3>
                  {member.instrument && <p className="mt-1 text-sm font-semibold text-stage">{member.instrument}</p>}
                  {member.bio && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-mute">{member.bio}</p>}
                </div>
              </article>
            ))}
          </div>
        ) : <p className="rounded-2xl border border-white/10 bg-white/[.03] p-6 text-sm text-mute">Band member profiles will appear here soon.</p>}
      </section>

      <section id="contact" className="mx-auto max-w-6xl px-5 pb-24 pt-16">
        <div className="relative overflow-hidden rounded-3xl border border-stage/25 bg-gradient-to-br from-red-950/60 via-panel to-panel p-7 sm:p-12">
          <div className="vibes-glow pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-stage/20 blur-[80px]" />
          <div className="relative">
            <p className="text-xs font-bold uppercase tracking-[.25em] text-stage">Make it happen</p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl font-extrabold md:text-6xl">Let's make your event unforgettable.</h2>
            <p className="mt-4 max-w-xl text-white/65">Have an event coming up? Get in touch with VIBES and let's talk music.</p>
            <div className="mt-8 flex flex-wrap gap-4 text-sm text-white/75">
              <p className="flex items-center gap-2"><Mail size={17} className="text-stage" />{b.email || 'Email coming soon'}</p>
              <p className="flex items-center gap-2"><Phone size={17} className="text-stage" />{b.phone || 'Phone coming soon'}</p>
            </div>
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="vibes-button mt-9 rounded-full border border-white/20 px-6 py-3 font-semibold hover:border-stage hover:bg-white/5">
              Back to top ↑
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-7 text-center text-xs tracking-wide text-mute">
        © {new Date().getFullYear()} {b.name}. Made for the love of live music.
      </footer>
    </main>
  )
}
