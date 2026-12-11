import { useRef, useState } from 'react'
import { Plus, Trash2, ChevronUp, ChevronDown, Music } from 'lucide-react'

const sectionTypes = [
  'Intro',
  'Verse',
  'Pre-Chorus',
  'Chorus',
  'Bridge',
  'Solo',
  'Outro',
]

const chordRoots = [
  'C', 'C#', 'Db', 'D', 'D#', 'Eb',
  'E', 'F', 'F#', 'Gb', 'G', 'G#',
  'Ab', 'A', 'A#', 'Bb', 'B',
]

const chordQualities = [
  { label: 'Major', suffix: '' },
  { label: 'Minor', suffix: 'm' },
  { label: '7', suffix: '7' },
  { label: 'Major 7', suffix: 'maj7' },
  { label: 'Minor 7', suffix: 'm7' },
  { label: 'Sus 2', suffix: 'sus2' },
  { label: 'Sus 4', suffix: 'sus4' },
  { label: 'Diminished', suffix: 'dim' },
  { label: 'Augmented', suffix: 'aug' },
  { label: 'Add 9', suffix: 'add9' },
  { label: 'Minor 7 flat 5', suffix: 'm7b5' },
  { label: '6', suffix: '6' },
  { label: '9', suffix: '9' },
]

function ChordInput({ value, onChange }) {
  const textareaRef = useRef(null)
  const [root, setRoot] = useState('C')
  const [quality, setQuality] = useState('')

  function insertChord(chord) {
    const textarea = textareaRef.current
    const current = value || ''
    const start = textarea?.selectionStart ?? current.length
    const end = textarea?.selectionEnd ?? current.length
    const before = current.slice(0, start)
    const after = current.slice(end)
    const leftSpace = before && !/[\\s|]$/.test(before) ? ' ' : ''
    const rightSpace = after && !/^[\\s|]/.test(after) ? ' ' : ''
    const next = before + leftSpace + chord + rightSpace + after

    onChange(next)

    requestAnimationFrame(() => {
      if (!textarea) return
      const cursor = (before + leftSpace + chord + rightSpace).length
      textarea.focus()
      textarea.setSelectionRange(cursor, cursor)
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-line bg-panel p-3">
        <div className="min-w-[105px] flex-1">
          <label className="mb-1 block text-xs text-mute">Root note</label>
          <select
            value={root}
            onChange={e => setRoot(e.target.value)}
            className="w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm"
          >
            {chordRoots.map(note => <option key={note} value={note}>{note}</option>)}
          </select>
        </div>

        <div className="min-w-[150px] flex-[2]">
          <label className="mb-1 block text-xs text-mute">Chord type</label>
          <select
            value={quality}
            onChange={e => setQuality(e.target.value)}
            className="w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm"
          >
            {chordQualities.map(item => (
              <option key={item.label} value={item.suffix}>{item.label}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => insertChord(root + quality)}
          className="flex items-center justify-center gap-2 rounded-lg bg-stage px-4 py-2 text-sm font-semibold text-black hover:brightness-110"
        >
          <Plus size={16} />
          Insert chord
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim', 'G7', 'Cmaj7', 'Dsus4'].map(chord => (
          <button
            key={chord}
            type="button"
            onClick={() => insertChord(chord)}
            className="rounded-lg border border-line bg-panel px-3 py-2 font-mono text-sm text-stage hover:border-stage"
          >
            {chord}
          </button>
        ))}
      </div>

      <textarea
        ref={textareaRef}
        value={value}
        onChange={e => onChange(e.target.value)}
        rows={3}
        placeholder="Add chord sheet here, e.g. G  D  Em  C. You can also insert chords using the chord picker above."
        spellCheck={false}
        className="w-full rounded-xl border border-line bg-panel px-4 py-3 font-mono text-base leading-7 outline-none focus:border-stage"
      />

      <p className="text-xs text-mute">
        Chord picker includes major, minor, 7th, maj7, sus, diminished, augmented and other common chord types. You can still type or paste a complete chord sheet.
      </p>
    </div>
  )
}

export function createSection(type = 'Verse', number = 1) {
  return {
    id: crypto.randomUUID(),
    type,
    label: type === 'Verse' ? `Verse ${number}` : type,
    lyrics: '',
    chords: '',
  }
}

export function sectionsFromSong(lyrics = [], chords = []) {
  if (!chords.length) return [createSection()]
  return chords.map((chord, index) => ({
    id: crypto.randomUUID(),
    type: chord.type || 'Verse',
    label: chord.label || `Section ${index + 1}`,
    lyrics: '',
    chords: chord.text || '',
  }))
}

export default function SongSectionsEditor({ sections, onChange, lyrics, onLyricsChange }) {
  function updateSection(id, field, value) {
    onChange(
      sections.map(section =>
        section.id === id
          ? { ...section, [field]: value }
          : section
      )
    )
  }

  function addSection() {
    const verseCount = sections.filter(s => s.type === 'Verse').length
    onChange([...sections, createSection('Verse', verseCount + 1)])
  }

  function removeSection(id) {
    if (sections.length === 1) return
    onChange(sections.filter(section => section.id !== id))
  }

  function moveSection(index, direction) {
    const newIndex = index + direction
    if (newIndex < 0 || newIndex >= sections.length) return

    const updated = [...sections]
    const [moved] = updated.splice(index, 1)
    updated.splice(newIndex, 0, moved)
    onChange(updated)
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-line bg-ink p-4">
        <label className="mb-2 block text-sm font-semibold text-mute">Complete lyrics</label>
        <textarea
          value={lyrics}
          onChange={e => onLyricsChange(e.target.value)}
          rows={10}
          placeholder="Paste or type the complete song lyrics here. No need to split them into verses or choruses."
          className="w-full rounded-xl border border-line bg-panel px-4 py-3 leading-7 outline-none focus:border-stage"
        />
      </div>

      <div>
        <h3 className="font-semibold">Chord sections</h3>
        <p className="mt-1 text-xs text-mute">Organize only the chord sheet into Intro, Verse, Chorus, Bridge, Solo and Outro.</p>
      </div>
      {sections.map((section, index) => (
        <div
          key={section.id}
          className="rounded-2xl border border-line bg-ink p-4"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stage/10 text-xs font-bold text-stage">
                {index + 1}
              </span>

              <select
                value={section.type}
                onChange={e => updateSection(section.id, 'type', e.target.value)}
                className="rounded-lg border border-line bg-panel px-3 py-2 text-sm"
              >
                {sectionTypes.map(type => <option key={type} value={type}>{type}</option>)}
              </select>

              <input
                value={section.label}
                onChange={e => updateSection(section.id, 'label', e.target.value)}
                placeholder="Section name"
                className="min-w-0 rounded-lg border border-line bg-panel px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center gap-1">
              <button type="button" onClick={() => moveSection(index, -1)} disabled={index === 0} className="rounded-lg p-2 text-mute hover:bg-raised disabled:opacity-30" title="Move up">
                <ChevronUp size={17} />
              </button>
              <button type="button" onClick={() => moveSection(index, 1)} disabled={index === sections.length - 1} className="rounded-lg p-2 text-mute hover:bg-raised disabled:opacity-30" title="Move down">
                <ChevronDown size={17} />
              </button>
              <button type="button" onClick={() => removeSection(section.id)} disabled={sections.length === 1} className="rounded-lg p-2 text-red-400 hover:bg-red-500/10 disabled:opacity-30" title="Remove section">
                <Trash2 size={17} />
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-mute">
                <Music size={16} />
                Chord sheet
              </div>
              <ChordInput
                value={section.chords}
                onChange={value => updateSection(section.id, 'chords', value)}
              />
            </div>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={addSection}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 py-4 text-sm font-semibold text-stage hover:border-stage"
      >
        <Plus size={18} />
        Add chord section
      </button>
    </div>
  )
}
