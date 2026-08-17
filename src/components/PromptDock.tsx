import { useState } from 'react'
import { STARTERS } from '../lib/types'
import { Volume2, VolumeX, ArrowUp } from 'lucide-react'

export function PromptDock({
  busy,
  pending,
  muted,
  onMute,
  onSubmit,
}: {
  busy: boolean
  pending: string
  muted: boolean
  onMute: () => void
  onSubmit: (prompt: string) => void
}) {
  const [value, setValue] = useState('')

  function send(next = value) {
    const q = next.trim()
    if (!q || busy) return
    onSubmit(q)
  }

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-6 md:px-8">
      {busy && (
        <p className="mx-auto mb-3 max-w-3xl text-center text-xs tracking-wide text-white/80">
          Processing request{pending ? ` · ${pending}` : '…'}
        </p>
      )}
      <div className="mx-auto flex max-w-3xl flex-wrap gap-2 pb-3">
        {STARTERS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={busy}
            onClick={() => {
              setValue(s)
              send(s)
            }}
            className="rounded-full border border-white/15 bg-black/20 px-3 py-1.5 text-xs tracking-wide text-white/80 backdrop-blur-md hover:border-white/35 disabled:opacity-40"
          >
            {s}
          </button>
        ))}
      </div>
      <form
        className="mx-auto flex max-w-3xl items-center gap-2 rounded-full border border-white/20 bg-black/35 p-1.5 pl-5 shadow-[0_20px_80px_rgba(0,0,0,0.35)] backdrop-blur-xl"
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={busy ? 'Tuning the air…' : 'Describe a feeling, a city, a moment…'}
          className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white outline-none placeholder:text-white/35 md:text-base"
          disabled={busy}
        />
        <button
          type="button"
          onClick={onMute}
          className="grid h-11 w-11 place-items-center rounded-full text-white/70 hover:bg-white/10"
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button
          type="submit"
          disabled={busy || !value.trim()}
          className="grid h-11 w-11 place-items-center rounded-full bg-white text-black disabled:opacity-40"
          aria-label="Generate"
        >
          <ArrowUp size={18} />
        </button>
      </form>
    </div>
  )
}
