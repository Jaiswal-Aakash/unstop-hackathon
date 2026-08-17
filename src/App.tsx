import { useMemo, useState } from 'react'
import { SceneCanvas } from './engine/SceneCanvas'
import { PromptDock } from './components/PromptDock'
import { ProcessBar } from './components/ProcessBar'
import { Verse } from './components/Verse'
import { MoodAudio } from './lib/audio'
import { generateScene } from './lib/gemini'
import { localScene } from './lib/localScene'
import type { SceneSpec } from './lib/types'

const audio = new MoodAudio()

export default function App() {
  const idle = useMemo(() => localScene('a room before the rain arrives'), [])
  const [spec, setSpec] = useState<SceneSpec>(idle)
  const [source, setSource] = useState<'gemini' | 'local' | 'idle'>('idle')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState('')
  const [muted, setMuted] = useState(false)
  const [error, setError] = useState('')

  async function run(prompt: string) {
    setBusy(true)
    setPending(prompt.trim())
    setError('')
    try {
      await audio.unlock()
      audio.setMuted(muted)
      const { spec: next, source: src } = await generateScene(prompt)
      setSpec(next)
      setSource(src)
      audio.apply(next)
      if (src === 'local') setError('Gemini unreachable — scene sketched on-device.')
    } catch (e) {
      const next = localScene(prompt)
      setSpec(next)
      setSource('local')
      audio.apply(next)
      setError(e instanceof Error ? e.message : 'Could not reach Gemini')
    } finally {
      setBusy(false)
      setPending('')
    }
  }

  return (
    <div className="relative h-full min-h-svh" aria-busy={busy}>
      <SceneCanvas spec={spec} />
      <div className="grain" />
      <ProcessBar active={busy} />

      <header className="absolute inset-x-0 top-0 z-10 flex items-start justify-between px-5 py-5 md:px-8">
        <div>
          <p className="text-[11px] tracking-[0.42em] text-white/55 uppercase">Mood → Motion</p>
          <p className="display mt-1 text-2xl italic">Drift</p>
        </div>
        <div className="flex gap-2">
          {spec.palette.slice(1).map((c) => (
            <span
              key={c}
              className="h-6 w-6 rounded-full border border-white/25 shadow-[0_0_20px_rgba(0,0,0,0.35)]"
              style={{ background: c }}
            />
          ))}
        </div>
      </header>

      <Verse spec={spec} source={source} />

      {error && (
        <p className="absolute bottom-36 left-1/2 z-20 w-[min(90%,28rem)] -translate-x-1/2 text-center text-xs text-white/55">
          {error}
        </p>
      )}

      <PromptDock
        busy={busy}
        pending={pending}
        muted={muted}
        onMute={() => {
          const next = !muted
          setMuted(next)
          audio.setMuted(next)
        }}
        onSubmit={run}
      />
    </div>
  )
}
