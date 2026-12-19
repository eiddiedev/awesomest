export type SoundKind =
  | 'step'
  | 'slide'
  | 'cabin'
  | 'steam'
  | 'paper'
  | 'tap'
  | 'tick'
  | 'news'
  | 'pause'
  | 'train'
  | 'drop'
  | 'rank'
  | 'launch'
  | 'count'
  | 'boom'
  | 'applause'
  | 'flop'

export type SoundPlayer = (kind: SoundKind | string, arg?: number | boolean) => void

export interface AudioController {
  unlock(): void
  mute(isMuted: boolean): void
  play: SoundPlayer
  ventilation(amount: number): void
  dispose(): void
}

interface VentilationRig {
  fade: GainNode
  rumble: BiquadFilterNode
  sources: AudioScheduledSourceNode[]
  amount: number
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext
  }
}

export function createAudioEngine(): AudioController {
  let ctx: AudioContext | null = null
  let bus: BiquadFilterNode | null = null
  let output: GainNode | null = null
  let grain: AudioBuffer | null = null
  let muted = false
  let lastCount = -1
  let page = 0
  let plant: VentilationRig | null = null
  const active = new Set<AudioScheduledSourceNode>()
  const volume = 0.62

  function unlock(): void {
    try {
      if (!ctx || ctx.state === 'closed') {
        const AudioCtor = window.AudioContext ?? window.webkitAudioContext
        if (!AudioCtor) return
        ctx = new AudioCtor()
        bus = ctx.createBiquadFilter()
        bus.type = 'highpass'
        bus.frequency.value = 32
        bus.Q.value = 0.6
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -16
        limiter.knee.value = 12
        limiter.ratio.value = 5
        limiter.attack.value = 0.004
        limiter.release.value = 0.15
        output = ctx.createGain()
        output.gain.value = muted ? 0 : volume
        bus.connect(limiter)
        limiter.connect(output)
        output.connect(ctx.destination)
        grain = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const samples = grain.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      }
      if (ctx.state !== 'running') {
        void ctx.resume().catch(() => {})
      }
    } catch {
      ctx = null
    }
  }

  function mute(isMuted: boolean): void {
    muted = Boolean(isMuted)
    if (!ctx || !output) return
    const now = ctx.currentTime
    output.gain.setTargetAtTime(muted ? 0 : volume, now, 0.006)
    if (muted) {
      for (const src of active) src.stop(now + 0.035)
    }
  }

  function play(kind: SoundKind | string, n: number | boolean = 0): void {
    if (muted || !ctx || !bus || !grain || ctx.state === 'closed') return
    const audioCtx = ctx
    const masterBus = bus
    const noiseBuffer = grain
    const now = audioCtx.currentTime + 0.003

    function voice(
      type: OscillatorType | 'bandpass' | 'lowpass',
      from: number,
      to: number,
      dur: number,
      level: number,
      delay = 0,
      attack = 0.003,
    ): void {
      const start = now + delay
      const end = start + dur
      const isNoise = type === 'bandpass' || type === 'lowpass'
      const amp = audioCtx.createGain()
      amp.gain.setValueAtTime(0, start)
      amp.gain.linearRampToValueAtTime(level, start + attack)
      amp.gain.exponentialRampToValueAtTime(0.00001, end)
      amp.connect(masterBus)

      if (isNoise) {
        const src = audioCtx.createBufferSource()
        const filter = audioCtx.createBiquadFilter()
        filter.type = type
        filter.Q.value = type === 'bandpass' ? 0.85 : 0.5
        filter.frequency.setValueAtTime(from, start)
        filter.frequency.exponentialRampToValueAtTime(to, end)
        src.buffer = noiseBuffer
        src.loop = true
        src.connect(filter)
        filter.connect(amp)
        active.add(src)
        src.onended = () => {
          active.delete(src)
          src.disconnect()
          filter.disconnect()
          amp.disconnect()
        }
        src.start(start, Math.random() * 0.7)
        src.stop(end + 0.005)
      } else {
        const osc = audioCtx.createOscillator()
        osc.type = type
        osc.frequency.setValueAtTime(from, start)
        osc.frequency.exponentialRampToValueAtTime(to, end)
        osc.connect(amp)
        active.add(osc)
        osc.onended = () => {
          active.delete(osc)
          osc.disconnect()
          amp.disconnect()
        }
        osc.start(start)
        osc.stop(end + 0.005)
      }
    }

    const thud = (hz: number, level: number, length: number, delay = 0) =>
      voice('sine', hz, hz * 0.29, length, level, delay, 0.004)

    function chime(hz: number, level: number, dur: number, delay = 0): void {
      voice('sine', hz, hz * 0.999, dur, level, delay, 0.005)
      voice('sine', hz * 2.013, hz * 2, dur * 0.38, level * 0.24, delay)
    }

    switch (kind) {
      case 'step':
        thud(102 + Math.random() * 18, 0.106, 0.15)
        voice('lowpass', 790, 130, 0.178, 0.074)
        if (n) voice('bandpass', 3500, 680, 0.19, 0.068, 0.021)
        break
      case 'slide':
        voice('lowpass', 100, 655, 0.79, 0.15, 0, 0.14)
        voice('triangle', 111, 62, 0.72, 0.014, 0.04, 0.18)
        thud(89, 0.161, 0.14, 0.71)
        break
      case 'cabin':
        voice('sine', 48, 69, 1.91, 0.094, 0, 0.44)
        voice('lowpass', 96, 422, 1.86, 0.258, 0, 0.59)
        break
      case 'steam':
        voice('lowpass', 170, 350, 3, 0.28, 0, 0.4)
        voice('bandpass', 710, 4700, 2.6, 0.131, 0.45, 0.53)
        chime(1661, 0.033, 0.084, 2.7)
        break
      case 'paper':
        voice('bandpass', 550, 2550, 0.62, 0.085, 0, 0.14)
        voice('bandpass', 2300, 780, 0.38, 0.065, 0.22, 0.05)
        break
      case 'tap': {
        const key = 365 + Math.random() * 60
        voice('bandpass', 2600, 900, 0.038, 0.1)
        voice('triangle', key, key * 0.73, 0.073, 0.12)
        voice('bandpass', 1420, 970, 0.042, 0.056, 0.044)
        break
      }
      case 'tick':
        voice('bandpass', ++page % 2 ? 1460 : 1620, 3700, 0.1, 0.064, 0, 0.016)
        thud(540, 0.052, 0.058, 0.025)
        break
      case 'news':
        chime(739.99, 0.107, 0.32)
        chime(987.77, 0.094, 0.44, 0.076)
        break
      case 'pause':
        thud(212, 0.19, 0.29)
        voice('bandpass', 2950, 620, 0.18, 0.096)
        chime(440, 0.147, 0.67, 0.04)
        chime(659.25, 0.094, 0.66, 0.05)
        break
      case 'train':
        voice('lowpass', 240, 2600, 0.51, 0.18, 0, 0.13)
        voice('triangle', 73.42, 293.66, 0.45, 0.13, 0, 0.045)
        chime(440, 0.102, 0.46, 0.17)
        break
      case 'drop':
        voice('triangle', 370, 268, 0.22, 0.109)
        chime(220, 0.13, 0.38, 0.103)
        thud(185, 0.12, 0.22, 0.105)
        break
      case 'rank':
        chime(587.33, 0.115, 0.27)
        chime(739.99, 0.116, 0.31, 0.058)
        chime(880, 0.12, 0.53, 0.118)
        break
      case 'launch':
        lastCount = -1
        thud(171, 0.25, 0.62)
        voice('bandpass', 390, 3500, 0.8, 0.114, 0, 0.25)
        for (const [i, hz] of [146.83, 220, 293.66, 440].entries()) {
          chime(hz, 0.117, 0.83, i * 0.062)
        }
        break
      case 'count': {
        const score = Math.max(0, Math.min(68, Math.round(Number(n) || 0)))
        if (score < 60 && now - lastCount < 0.047) return
        lastCount = now
        const pitches = [659.25, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98, 1760, 2349.32]
        const hz =
          score < 60
            ? 146.83 * 2 ** (Math.floor(score * 0.43) / 12)
            : (pitches[score - 60] ?? 2349.32)
        if (score < 60) {
          voice('triangle', hz, hz, 0.095, 0.085 + score * 0.0006)
          voice('bandpass', 2500, 1400, 0.032, 0.047)
        } else {
          chime(hz, 0.129, score === 67 ? 0.24 : 0.4)
          thud(184, 0.12, 0.19)
        }
        if (score === 64) {
          voice('triangle', 587, 1047, 0.192, 0.13, 0.047)
          chime(1568, 0.106, 0.33, 0.123)
        } else if (score === 65) {
          voice('triangle', 488, 78, 0.36, 0.167, 0.015, 0.046)
          thud(167, 0.225, 0.32, 0.164)
          voice('lowpass', 2200, 280, 0.29, 0.207, 0.162)
        }
        break
      }
      case 'boom': {
        thud(164, 0.48, 1.18)
        voice('lowpass', 4700, 110, 1.27, 0.36, 0, 0.009)
        voice('lowpass', 970, 110, 1.65, 0.31, 0.076, 0.055)
        const chord = [146.83, 220, 293.66, 369.99, 440, 587.33, 879.99, 1174.66]
        chord.forEach((hz, i) => {
          const delay = 0.06 + i * 0.044
          chime(hz, 0.154 - i * 0.01, 1.95 - i * 0.064, delay)
          voice('sine', hz * 1.004, hz, 1.5, 0.045, delay + 0.12, 0.046)
        })
        break
      }
      case 'applause': {
        voice('bandpass', 610, 1120, 3.66, 0.28, 0, 0.37)
        voice('bandpass', 860, 560, 3.37, 0.17, 0.156, 0.44)
        for (let i = 0; i < 40; i++) {
          const t = 0.091 + 0.062 * i + Math.random() * 0.078
          voice('bandpass', 1140 + Math.random() * 2640, 630, 0.147, 0.102 * (1 - i / 55), t)
        }
        break
      }
      case 'flop':
        voice('triangle', 494, 112, 0.59, 0.17, 0, 0.03)
        voice('sine', 370, 96, 0.43, 0.14, 0.162)
        thud(194, 0.23, 0.34, 0.395)
        voice('bandpass', 1280, 250, 0.24, 0.128, 0.39)
        thud(351, 0.12, 0.145, 0.583)
        break
    }
  }

  function ventilation(amount: number): void {
    if (!ctx || !bus || !grain || (!plant && !amount)) return
    if (!plant) {
      const fade = ctx.createGain()
      fade.gain.value = 0
      fade.connect(bus)
      const rumble = ctx.createBiquadFilter()
      rumble.type = 'lowpass'
      rumble.frequency.value = 515
      rumble.Q.value = 0.65
      const wind = ctx.createBufferSource()
      wind.buffer = grain
      wind.loop = true
      wind.connect(rumble)
      rumble.connect(fade)
      wind.start()
      const sources: AudioScheduledSourceNode[] = [wind]
      for (const hz of [66, 67.4, 134.7, 193.2]) {
        const rotor = ctx.createOscillator()
        const gain = ctx.createGain()
        rotor.frequency.value = hz
        gain.gain.value = hz < 100 ? 0.063 : 0.023
        rotor.connect(gain)
        gain.connect(fade)
        rotor.start()
        sources.push(rotor)
      }
      plant = { fade, rumble, sources, amount: -1 }
    }
    if ((Math.abs(plant.amount - amount) < 0.015 && amount !== 0) || plant.amount === amount) {
      return
    }
    plant.amount = amount
    const now = ctx.currentTime
    plant.fade.gain.setTargetAtTime(amount * 0.61, now, 0.177)
    plant.rumble.frequency.setTargetAtTime(340 + 820 * amount, now, 0.256)
  }

  function dispose(): void {
    for (const src of active) {
      try {
        src.stop()
      } catch {
        // Ignore already stopped sources.
      }
    }
    active.clear()
    if (plant) {
      for (const src of plant.sources) {
        try {
          src.stop()
        } catch {
          // Ignore already stopped sources.
        }
      }
      plant.fade.disconnect()
      plant.rumble.disconnect()
      plant = null
    }
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => {})
    }
    ctx = null
    bus = null
    output = null
    grain = null
  }

  return { unlock, mute, play, ventilation, dispose }
}
