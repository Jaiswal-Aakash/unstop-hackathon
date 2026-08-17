import { clamp } from './color'
import { localScene } from './localScene'
import { SHAPES, TEXTURES, type ParticleShape, type SceneSpec, type AudioTexture } from './types'

const MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest']

const SYSTEM = `You design a live generative visual (canvas, not a photograph) from a feeling.
Return ONLY JSON with this shape:
{
  "title": "2-4 words",
  "poem": "one or two short poetic sentences, no quotes around the whole field",
  "mood": "one adjective",
  "palette": ["#rrggbb","#rrggbb","#rrggbb","#rrggbb","#rrggbb"],
  "speed": 0.12,
  "density": 0.5,
  "energy": 0.4,
  "particleShape": "wave",
  "audio": { "baseHz": 110, "texture": "drone", "volume": 0.18 }
}
Rules:
- palette[0] is a very dark background. Others are accents. All valid hex.
- speed, density, energy are numbers between 0.12 and 0.95
- particleShape is exactly one of: wave, particles, blobs, rain, mist, constellation, grid
- audio.texture is exactly one of: drone, rain, pulse, wind
- Match the prompt's climate (rain, exam nerves, kitchen warmth, city night). Be specific, not generic "calm".`

export function readGeminiKey(): string {
  const env = String(import.meta.env.VITE_GEMINI_KEY ?? '').trim()
  try {
    return (localStorage.getItem('drift.geminiKey') ?? env).trim()
  } catch {
    return env
  }
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim()
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/)
  const text = fenced?.[1] ?? trimmed
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('Gemini did not return JSON')
  return JSON.parse(text.slice(start, end + 1)) as unknown
}

function asShape(v: unknown): ParticleShape {
  const s = String(v ?? '').toLowerCase()
  if (SHAPES.includes(s as ParticleShape)) return s as ParticleShape
  if (/rain|storm/.test(s)) return 'rain'
  if (/wave|tide|ocean/.test(s)) return 'wave'
  if (/blob|orb/.test(s)) return 'blobs'
  if (/grid|exam/.test(s)) return 'grid'
  if (/star|constellation/.test(s)) return 'constellation'
  if (/mist|fog/.test(s)) return 'mist'
  if (/particle|spark/.test(s)) return 'particles'
  return 'mist'
}

function asTexture(v: unknown): AudioTexture {
  const s = String(v ?? '').toLowerCase()
  if (TEXTURES.includes(s as AudioTexture)) return s as AudioTexture
  if (/rain/.test(s)) return 'rain'
  if (/wind/.test(s)) return 'wind'
  if (/pulse|beat/.test(s)) return 'pulse'
  return 'drone'
}

function asHex(v: unknown, fallback: string): string {
  const s = String(v ?? '')
  return /^#?[0-9a-fA-F]{6}$/.test(s) ? (s.startsWith('#') ? s : `#${s}`) : fallback
}

function normalize(raw: unknown, prompt: string): SceneSpec {
  const fallback = localScene(prompt)
  if (!raw || typeof raw !== 'object') return fallback
  const o = raw as Record<string, unknown>
  const audio = (o.audio && typeof o.audio === 'object' ? o.audio : {}) as Record<string, unknown>
  const paletteIn = Array.isArray(o.palette) ? o.palette : fallback.palette
  const palette = fallback.palette.map((c, i) => asHex(paletteIn[i], c))
  return {
    title: String(o.title ?? fallback.title).slice(0, 48),
    poem: String(o.poem ?? fallback.poem).slice(0, 280),
    mood: String(o.mood ?? fallback.mood).slice(0, 32),
    palette,
    speed: clamp(Number(o.speed) || fallback.speed, 0.08, 1),
    density: clamp(Number(o.density) || fallback.density, 0.12, 1),
    energy: clamp(Number(o.energy) || fallback.energy, 0.08, 1),
    particleShape: asShape(o.particleShape),
    audio: {
      baseHz: clamp(Number(audio.baseHz) || fallback.audio.baseHz, 40, 280),
      texture: asTexture(audio.texture),
      volume: clamp(Number(audio.volume) || fallback.audio.volume, 0.04, 0.45),
    },
  }
}

async function generateWithModel(key: string, model: string, prompt: string): Promise<SceneSpec> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': key,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: `Feeling / scene: ${prompt}` }] }],
      generationConfig: {
        temperature: 0.95,
        responseMimeType: 'application/json',
      },
    }),
  })
  const json = (await res.json()) as {
    error?: { message?: string }
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  if (!res.ok) throw new Error(json.error?.message || `Gemini ${res.status}`)
  const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('\n') ?? ''
  return normalize(extractJson(text), prompt)
}

export async function generateScene(prompt: string): Promise<{ spec: SceneSpec; source: 'gemini' | 'local' }> {
  const q = prompt.trim()
  if (!q) return { spec: localScene('a quiet room'), source: 'local' }
  const key = readGeminiKey()
  if (!key) return { spec: localScene(q), source: 'local' }
  let last = 'Gemini failed'
  for (const model of MODELS) {
    try {
      const spec = await generateWithModel(key, model, q)
      return { spec, source: 'gemini' }
    } catch (e) {
      last = e instanceof Error ? e.message : 'Gemini failed'
    }
  }
  console.warn(last)
  return { spec: localScene(q), source: 'local' }
}
