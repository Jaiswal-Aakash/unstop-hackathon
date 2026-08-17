import type { SceneSpec } from './types'

export class MoodAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private oscA: OscillatorNode | null = null
  private oscB: OscillatorNode | null = null
  private filter: BiquadFilterNode | null = null
  private noiseGain: GainNode | null = null
  private lfo: OscillatorNode | null = null
  muted = false

  async unlock(): Promise<void> {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume()
      return
    }
    const ctx = new AudioContext()
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 420
    filter.Q.value = 0.7
    filter.connect(master)

    const oscA = ctx.createOscillator()
    oscA.type = 'sine'
    oscA.frequency.value = 110
    const gA = ctx.createGain()
    gA.gain.value = 0.22
    oscA.connect(gA).connect(filter)

    const oscB = ctx.createOscillator()
    oscB.type = 'triangle'
    oscB.frequency.value = 165
    const gB = ctx.createGain()
    gB.gain.value = 0.08
    oscB.connect(gB).connect(filter)

    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noiseBuf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource()
    noise.buffer = noiseBuf
    noise.loop = true
    const noiseFilter = ctx.createBiquadFilter()
    noiseFilter.type = 'highpass'
    noiseFilter.frequency.value = 900
    const noiseGain = ctx.createGain()
    noiseGain.gain.value = 0.04
    noise.connect(noiseFilter).connect(noiseGain).connect(master)

    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.12
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 40
    lfo.connect(lfoGain).connect(filter.frequency)

    oscA.start()
    oscB.start()
    noise.start()
    lfo.start()

    this.ctx = ctx
    this.master = master
    this.oscA = oscA
    this.oscB = oscB
    this.filter = filter
    this.noiseGain = noiseGain
    this.lfo = lfo
  }

  apply(spec: SceneSpec): void {
    if (!this.ctx || !this.master || !this.oscA || !this.oscB || !this.filter) return
    const t = this.ctx.currentTime
    const vol = this.muted ? 0 : spec.audio.volume
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.linearRampToValueAtTime(vol, t + 0.6)
    this.oscA.frequency.linearRampToValueAtTime(spec.audio.baseHz, t + 0.5)
    this.oscB.frequency.linearRampToValueAtTime(spec.audio.baseHz * 1.5, t + 0.5)
    const cuts: Record<SceneSpec['audio']['texture'], number> = {
      drone: 380,
      rain: 2400,
      pulse: 900,
      wind: 1600,
    }
    this.filter.frequency.linearRampToValueAtTime(cuts[spec.audio.texture], t + 0.4)
    if (this.noiseGain) {
      const n = spec.audio.texture === 'rain' || spec.audio.texture === 'wind' ? 0.07 : 0.015
      this.noiseGain.gain.linearRampToValueAtTime(n, t + 0.4)
    }
    if (this.lfo) {
      this.lfo.frequency.linearRampToValueAtTime(spec.audio.texture === 'pulse' ? 1.4 : 0.11, t + 0.4)
    }
  }

  setMuted(next: boolean): void {
    this.muted = next
    if (!this.ctx || !this.master) return
    this.master.gain.linearRampToValueAtTime(next ? 0 : 0.16, this.ctx.currentTime + 0.2)
  }
}
