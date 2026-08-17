export const SHAPES = ['wave', 'particles', 'blobs', 'rain', 'mist', 'constellation', 'grid'] as const
export type ParticleShape = (typeof SHAPES)[number]

export const TEXTURES = ['drone', 'rain', 'pulse', 'wind'] as const
export type AudioTexture = (typeof TEXTURES)[number]

export interface SceneSpec {
  title: string
  poem: string
  mood: string
  palette: string[]
  speed: number
  density: number
  energy: number
  particleShape: ParticleShape
  audio: {
    baseHz: number
    texture: AudioTexture
    volume: number
  }
}

export const STARTERS = [
  'rainy Tokyo night',
  'first day of monsoon',
  'the feeling before an exam',
  'last metro home',
  "grandmother's kitchen at 6am",
  'the hour after a fight',
]
