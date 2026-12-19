// One shared graph for the building, with locally synthesized sounds.
export function makeAudio() {
  let ctx, bus, output, grain
  let muted = false
  let lastCount = -1
  let page = 0
  const active = new Set()
  const volume = 0.62

  function unlock() {
    try {
      if (!ctx || ctx.state === 'closed') {
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) return
        ctx = new Audio()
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
      if (ctx.state !== 'running') ctx.resume().catch(() => {})
    } catch {
      // Some embedded browsers disable Web Audio. Keep the desk usable.
      ctx = null
    }
  }

  function mute(isMuted) {
    muted = Boolean(isMuted)
    if (!ctx || !output) return
    const now = ctx.currentTime
    output.gain.setTargetAtTime(muted ? 0 : volume, now, 0.006)
    if (muted) for (const voice of active) voice.stop(now + 0.035)
  }

  function play(kind, n = 0) {
    if (muted || !ctx || ctx.state === 'closed') return
    const now = ctx.currentTime + 0.003

    // For noise voices the two frequencies control the filter sweep.
    function voice(type, from, to, dur, level, delay = 0, attack = 0.003) {
      const start = now + delay
      const end = start + dur
      const noise = type === 'bandpass' || type === 'lowpass'
      const src = noise ? ctx.createBufferSource() : ctx.createOscillator()
      const instrument = noise ? ctx.createBiquadFilter() : src
      instrument.type = type
      if (noise) {
        src.buffer = grain
        src.loop = true
        instrument.Q.value = type === 'bandpass' ? 0.85 : 0.5
        src.connect(instrument)
      }
      instrument.frequency.setValueAtTime(from, start)
      instrument.frequency.exponentialRampToValueAtTime(to, end)
      const amp = ctx.createGain()
      amp.gain.setValueAtTime(0, start)
      amp.gain.linearRampToValueAtTime(level, start + attack)
      amp.gain.exponentialRampToValueAtTime(0.00001, end)
      instrument.connect(amp)
      amp.connect(bus)
      active.add(src)
      src.onended = () => {
        active.delete(src)
        src.disconnect()
        if (noise) instrument.disconnect()
        amp.disconnect()
      }
      if (noise) src.start(start, Math.random() * 0.7)
      else src.start(start)
      src.stop(end + 0.005)
    }

    const thud = (hz, level, length, delay = 0) =>
      voice('sine', hz, hz * 0.29, length, level, delay, 0.004)

    function chime(hz, level, dur, delay = 0) {
      voice('sine', hz, hz * 0.999, dur, level, delay, 0.005)
      voice('sine', hz * 2.013, hz * 2, dur * 0.38, level * 0.24, delay)
    }

    switch (kind) {
      case 'step':
        thud(102 + Math.random()*18,.106,.15)
        voice('lowpass',790,130,.178,.074)
        if(n)voice('bandpass',3500,680,.19,.068,.021)
        break
      case 'slide':
        voice('lowpass',100,655,.79,.15,0,.14)
        voice('triangle',111,62,.72,.014,.04,.18)
        thud(89,.161,.14,.71)
        break
      case 'cabin':
        voice('sine',48,69,1.91,.094,0,.44)
        voice('lowpass',96,422,1.86,.258,0,.59)
        break
      case 'steam':
        voice('lowpass',170,350,3,.28,0,.4)
        voice('bandpass',710,4700,2.6,.131,.45,.53)
        chime(1661,.033,.084,2.7)
        break
      case 'paper':
        voice('bandpass',550,2550,.62,.085,0,.14)
        voice('bandpass',2300,780,.38,.065,.22,.05)
        break
      case 'tap': {
        const key = 365 + Math.random() * 60
        voice('bandpass', 2600, 900, 0.038, 0.1)
        voice('triangle', key, key * 0.73, 0.073, 0.12)
        voice('bandpass', 1420, 970, 0.042, 0.056, 0.044)
        break
      }
      case 'tick':
        // Alternating pages avoid a rigid metronome at five days per second.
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
        ;[146.83, 220, 293.66, 440].forEach((hz, i) => chime(hz, 0.117, 0.83, i * 0.062))
        break
      case 'count': {
        const score = Math.max(0, Math.min(68, Math.round(Number(n) || 0)))
        // The visual counter owns the tempo. Keep fast frames from stacking.
        if (score < 60 && now - lastCount < 0.047) return
        lastCount = now
        const pitches = [659.25, 739.99, 880, 987.77, 1174.66, 1318.51, 1479.98, 1760, 2349.32]
        const hz = score < 60 ? 146.83 * 2 ** (Math.floor(score * 0.43) / 12) : pitches[score - 60]
        if (score < 60) {
          voice('triangle', hz, hz, 0.095, 0.085 + score * 0.0006)
          voice('bandpass', 2500, 1400, 0.032, 0.047)
        } else {
          chime(hz, 0.129, score === 67 ? 0.24 : 0.4)
          thud(184, 0.12, 0.19)
        }
        if (score === 64) {
          // A quick double take, then the chair gives way at 65.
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
        voice('bandpass',610,1120,3.66,.28,0,.37)
        voice('bandpass',860,560,3.37,.17,.156,.44)
        for(let i=0;i<40;i++){
          const t=.091+.062*i+Math.random()*.078
          voice('bandpass',1140+Math.random()*2640,630,.147,.102*(1-i/55),t)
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

// Filtered air and two slightly detuned rotors. The crossfade is tied to
  // the door and the walking position, so the fan bed never jumps floors.
  let plant
  function ventilation(amount) {
    if (!ctx || !bus || (!plant && !amount)) return
    if (!plant) {
      const fade=ctx.createGain()
      fade.gain.value=0
      fade.connect(bus)
      const rumble=ctx.createBiquadFilter()
      rumble.type='lowpass'
      rumble.frequency.value=515
      rumble.Q.value=.65
      const wind=ctx.createBufferSource()
      wind.buffer=grain;wind.loop=true
      wind.connect(rumble);rumble.connect(fade);wind.start()
      for(const hz of [66,67.4,134.7,193.2]){
        const rotor=ctx.createOscillator(),gain=ctx.createGain()
        rotor.frequency.value=hz
        gain.gain.value=hz<100?.063:.023
        rotor.connect(gain);gain.connect(fade);rotor.start()
      }
      plant={fade,rumble,amount:-1}
    }
    if(Math.abs(plant.amount-amount)<.015&&amount!==0||plant.amount===amount)return
    plant.amount=amount
    const now=ctx.currentTime
    plant.fade.gain.setTargetAtTime(amount*.61,now,.177)
    plant.rumble.frequency.setTargetAtTime(340+820*amount,now,.256)
  }

  return { unlock, mute, play, ventilation }
}
