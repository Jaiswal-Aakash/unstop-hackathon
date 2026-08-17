import { hslToHex, hash32, unit } from './color'
import { SHAPES, TEXTURES, type ParticleShape, type SceneSpec, type AudioTexture } from './types'

function pickShape(prompt: string, n: number): ParticleShape {
  const p = prompt.toLowerCase()
  if (/rain|storm|tokyo|neon/.test(p)) return 'rain'
  if (/exam|wait|still|before|anxious|grid|metro/.test(p)) return 'grid'
  if (/monsoon|ocean|tide|wave|sea/.test(p)) return 'wave'
  if (/star|night|sky|constellation/.test(p)) return 'constellation'
  if (/fight|anger|fire|pulse/.test(p)) return 'particles'
  if (/mist|fog|quiet|kitchen|morning/.test(p)) return 'mist'
  if (/blob|soft|love|warm/.test(p)) return 'blobs'
  return SHAPES[n % SHAPES.length]
}

function pickTexture(prompt: string, shape: ParticleShape): AudioTexture {
  const p = prompt.toLowerCase()
  if (/rain|monsoon|storm/.test(p)) return 'rain'
  if (/wind|night|tokyo/.test(p)) return 'wind'
  if (/exam|pulse|fight|metro/.test(p)) return 'pulse'
  if (shape === 'rain') return 'rain'
  if (shape === 'grid' || shape === 'particles') return 'pulse'
  return TEXTURES[0]
}

export function localScene(prompt: string): SceneSpec {
  const h = hash32(prompt.trim().toLowerCase() || 'quiet')
  const hue = h % 360
  const shape = pickShape(prompt, h >>> 8)
  const palette = [
    hslToHex((hue + 200) % 360, 0.28, 0.07),
    hslToHex(hue, 0.55, 0.48),
    hslToHex((hue + 38) % 360, 0.42, 0.62),
    hslToHex((hue + 190) % 360, 0.35, 0.22),
    hslToHex((hue + 12) % 360, 0.18, 0.86),
  ]
  const speed = 0.18 + unit(h, 1) * 0.7
  const energy = 0.2 + unit(h, 2) * 0.7
  const title = prompt.trim().slice(0, 42) || 'Quiet room'
  return {
    title,
    poem: fallbackPoem(prompt, shape),
    mood: moodWord(shape, h),
    palette,
    speed,
    density: 0.35 + unit(h, 3) * 0.5,
    energy,
    particleShape: shape,
    audio: {
      baseHz: 70 + Math.round(unit(h, 4) * 110),
      texture: pickTexture(prompt, shape),
      volume: 0.12 + unit(h, 5) * 0.16,
    },
  }
}

function moodWord(shape: ParticleShape, h: number): string {
  const map: Record<ParticleShape, string[]> = {
    wave: ['tidal', 'homesick', 'slow'],
    particles: ['restless', 'bright', 'electric'],
    blobs: ['tender', 'hazy', 'warm'],
    rain: ['nocturnal', 'melancholic', 'wet'],
    mist: ['quiet', 'early', 'soft'],
    constellation: ['distant', 'awake', 'clear'],
    grid: ['tight', 'waiting', 'precise'],
  }
  const list = map[shape]
  return list[h % list.length]
}

function fallbackPoem(prompt: string, shape: ParticleShape): string {
  const p = prompt.trim() || 'this hour'
  const lines: Record<ParticleShape, string> = {
    wave: `${p} moves in long breaths. Colour arrives before the weather does.`,
    particles: `Tiny sparks of ${p} refuse to sit still.`,
    blobs: `Something nameless about ${p} keeps changing shape.`,
    rain: `Glass, neon, and the kind of silence ${p} always carries.`,
    mist: `${p} is steam on a window you have not wiped yet.`,
    constellation: `Points of ${p} hold their distance and still belong together.`,
    grid: `Every line of ${p} is trying not to shake.`,
  }
  return lines[shape]
}
