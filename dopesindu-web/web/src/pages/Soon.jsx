import { Link } from 'react-router-dom'

export default function Soon({ title, phase }) {
  return (
    <div className="mx-auto max-w-xl px-5 pt-10">
      <h1 className="font-display text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-mute">This page gets built in {phase}.</p>
      <Link to="/" className="mt-6 inline-block rounded-full border border-line px-5 py-2 text-sm hover:border-stage">
        Back to home
      </Link>
    </div>
  )
}
