export type SoundId = 'rain' | 'ocean' | 'brown' | 'pink' | 'hum' | 'wind'

export const SOUND_IDS: SoundId[] = ['rain', 'ocean', 'brown', 'pink', 'hum', 'wind']

type NoiseKind = 'white' | 'pink' | 'brown'

interface Track {
  src: AudioBufferSourceNode
  vol: GainNode
  extras: AudioScheduledSourceNode[]
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

function makeBuffer(ctx: AudioContext, kind: NoiseKind): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 6)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  let b6 = 0
  let last = 0

  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1
    let sample: number
    if (kind === 'white') {
      sample = white * 0.32
    } else if (kind === 'pink') {
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.969 * b2 + white * 0.153852
      b3 = 0.8665 * b3 + white * 0.3104856
      b4 = 0.55 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.016898
      sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11
      b6 = white * 0.115926
    } else {
      last = (last + 0.02 * white) / 1.02
      sample = last * 3.5
    }
    data[i] = Math.max(-1, Math.min(1, sample))
  }

  const fade = Math.floor(ctx.sampleRate * 0.012)
  for (let i = 0; i < fade; i += 1) {
    const gain = i / fade
    data[i] *= gain
    data[length - 1 - i] *= gain
  }
  return buffer
}

class SoundEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private buffers = new Map<NoiseKind, AudioBuffer>()
  private tracks = new Map<SoundId, Track>()
  private wanted = new Map<SoundId, number>()
  private masterLevel = 0.8

  ensure(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    const master = ctx.createGain()
    master.gain.value = this.masterLevel
    master.connect(ctx.destination)
    this.ctx = ctx
    this.master = master
    for (const [id, level] of this.wanted) {
      if (level > 0) this.applyVolume(id, level, true)
    }
  }

  private buffer(kind: NoiseKind): AudioBuffer {
    const ctx = this.ctx as AudioContext
    let buffer = this.buffers.get(kind)
    if (!buffer) {
      buffer = makeBuffer(ctx, kind)
      this.buffers.set(kind, buffer)
    }
    return buffer
  }

  private build(id: SoundId): Track {
    const ctx = this.ctx as AudioContext
    const master = this.master as GainNode
    const src = ctx.createBufferSource()
    src.loop = true
    const vol = ctx.createGain()
    vol.gain.value = 0
    vol.connect(master)
    const extras: AudioScheduledSourceNode[] = []

    if (id === 'rain') {
      src.buffer = this.buffer('white')
      const hp = ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 850
      hp.Q.value = 0.4
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 7200
      lp.Q.value = 0.5
      src.connect(hp).connect(lp).connect(vol)
    } else if (id === 'ocean') {
      src.buffer = this.buffer('brown')
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 680
      const env = ctx.createGain()
      env.gain.value = 0.55
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.07
      const depth = ctx.createGain()
      depth.gain.value = 0.3
      lfo.connect(depth)
      depth.connect(env.gain)
      src.connect(lp).connect(env).connect(vol)
      lfo.start()
      extras.push(lfo)
    } else if (id === 'wind') {
      src.buffer = this.buffer('pink')
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 480
      bp.Q.value = 0.9
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 2400
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.045
      const depth = ctx.createGain()
      depth.gain.value = 240
      lfo.connect(depth)
      depth.connect(bp.frequency)
      src.connect(bp).connect(lp).connect(vol)
      lfo.start()
      extras.push(lfo)
    } else if (id === 'hum') {
      src.buffer = this.buffer('brown')
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 260
      src.connect(lp).connect(vol)
    } else if (id === 'pink') {
      src.buffer = this.buffer('pink')
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 9000
      src.connect(lp).connect(vol)
    } else {
      src.buffer = this.buffer('brown')
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 1600
      src.connect(lp).connect(vol)
    }

    src.start()
    const track: Track = { src, vol, extras }
    this.tracks.set(id, track)
    return track
  }

  private applyVolume(id: SoundId, value: number, immediate: boolean): void {
    if (!this.ctx) return
    const level = Math.pow(clamp01(value), 1.6) * 0.9
    const existing = this.tracks.get(id)
    const now = this.ctx.currentTime

    if (level > 0.0005) {
      const track = existing ?? this.build(id)
      track.vol.gain.cancelScheduledValues(now)
      if (immediate) track.vol.gain.setValueAtTime(level, now)
      else track.vol.gain.setTargetAtTime(level, now, 0.12)
      return
    }

    if (existing) {
      existing.vol.gain.setTargetAtTime(0, now, 0.08)
      this.tracks.delete(id)
      window.setTimeout(() => {
        try {
          existing.src.stop()
          existing.extras.forEach((node) => node.stop())
        } catch {
          /* already stopped */
        }
        existing.vol.disconnect()
      }, 450)
    }
  }

  setVolume(id: SoundId, value: number): void {
    this.wanted.set(id, clamp01(value))
    this.applyVolume(id, value, false)
  }

  setMaster(value: number): void {
    this.masterLevel = clamp01(value)
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.masterLevel, this.ctx.currentTime, 0.1)
    }
  }

  fadeOut(seconds: number): void {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    for (const [id, track] of this.tracks) {
      track.vol.gain.cancelScheduledValues(now)
      track.vol.gain.setTargetAtTime(0, now, Math.max(0.05, seconds / 3))
      this.tracks.delete(id)
      const extra = track
      window.setTimeout(() => {
        try {
          extra.src.stop()
          extra.extras.forEach((node) => node.stop())
        } catch {
          /* already stopped */
        }
        extra.vol.disconnect()
      }, seconds * 1000 + 200)
    }
    for (const id of this.wanted.keys()) this.wanted.set(id, 0)
  }

  volumeOf(id: SoundId): number {
    return this.wanted.get(id) ?? 0
  }
}

export const engine = new SoundEngine()
