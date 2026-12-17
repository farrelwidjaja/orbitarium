import { useApp } from '../state/store'

/**
 * Suara latar prosedural. Semua bunyi dibuat langsung oleh Web Audio API
 * (osilator dan derau yang disaring), jadi tidak ada file musik berhak cipta.
 * Suara tidak pernah berbunyi sendiri: AudioContext baru dibuat setelah
 * pengguna menekan tombol Suara.
 */
class SpaceAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private nodes: AudioScheduledSourceNode[] = []
  private running = false

  private build() {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return false
    const ctx = new Ctx()
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)

    // Dengung rendah: dua nada yang sedikit berbeda frekuensinya agar terdengar "bernapas".
    const droneFilter = ctx.createBiquadFilter()
    droneFilter.type = 'lowpass'
    droneFilter.frequency.value = 420
    droneFilter.Q.value = 0.6
    const droneGain = ctx.createGain()
    droneGain.gain.value = 0.16
    droneFilter.connect(droneGain).connect(master)
    for (const [f, type, g] of [
      [55, 'sine', 0.55],
      [55.4, 'sine', 0.45],
      [82.4, 'triangle', 0.18],
      [110.2, 'sine', 0.12],
    ] as const) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = f
      const og = ctx.createGain()
      og.gain.value = g
      o.connect(og).connect(droneFilter)
      o.start()
      this.nodes.push(o)
    }

    // Desau angin kosmik: derau putih yang disaring dan dibuka-tutup sangat pelan.
    const len = ctx.sampleRate * 4
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    let last = 0
    for (let i = 0; i < len; i++) {
      // Derau "coklat" yang lebih lembut dari derau putih.
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
      data[i] = last * 3.2
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    noise.loop = true
    const nf = ctx.createBiquadFilter()
    nf.type = 'bandpass'
    nf.frequency.value = 320
    nf.Q.value = 0.8
    const ng = ctx.createGain()
    ng.gain.value = 0.22
    noise.connect(nf).connect(ng).connect(master)
    noise.start()
    this.nodes.push(noise)

    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.045
    const lfoGain = ctx.createGain()
    lfoGain.gain.value = 180
    lfo.connect(lfoGain).connect(nf.frequency)
    lfo.start()
    this.nodes.push(lfo)

    const lfo2 = ctx.createOscillator()
    lfo2.frequency.value = 0.07
    const lfo2Gain = ctx.createGain()
    lfo2Gain.gain.value = 140
    lfo2.connect(lfo2Gain).connect(droneFilter.frequency)
    lfo2.start()
    this.nodes.push(lfo2)

    this.ctx = ctx
    this.master = master
    return true
  }

  start(volume: number) {
    if (!this.ctx && !this.build()) return
    const ctx = this.ctx!
    void ctx.resume()
    this.running = true
    this.setVolume(volume, 1.6)
  }

  stop() {
    if (!this.ctx || !this.master) return
    this.running = false
    const t = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setTargetAtTime(0, t, 0.25)
    window.setTimeout(() => {
      if (!this.running) void this.ctx?.suspend()
    }, 1500)
  }

  setVolume(v: number, ramp = 0.2) {
    if (!this.ctx || !this.master || !this.running) return
    const t = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setTargetAtTime(Math.max(0, Math.min(1, v)) * 0.6, t, ramp / 3)
  }

  /** Denting lembut saat kamera tiba di sebuah benda. */
  chime(seed = 0) {
    if (!this.ctx || !this.master || !this.running) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const notes = [392, 440, 523.25, 587.33, 659.25]
    const f = notes[Math.abs(seed) % notes.length]
    for (const [mul, g] of [
      [1, 0.14],
      [2, 0.05],
    ] as const) {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f * mul
      const env = ctx.createGain()
      env.gain.setValueAtTime(0, t)
      env.gain.linearRampToValueAtTime(g, t + 0.04)
      env.gain.exponentialRampToValueAtTime(0.0001, t + 2.4)
      o.connect(env).connect(this.master)
      o.start(t)
      o.stop(t + 2.5)
    }
  }

  /** Dijeda saat tab disembunyikan dan dilanjutkan saat kembali. */
  setHidden(hidden: boolean) {
    if (!this.ctx || !this.running) return
    if (hidden) void this.ctx.suspend()
    else void this.ctx.resume()
  }
}

export const spaceAudio = new SpaceAudio()

function hash(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return h
}

/** Menghubungkan suara ke state aplikasi. Dipanggil sekali saat aplikasi dimuat. */
export function bindAudio() {
  const unsub = useApp.subscribe((s, prev) => {
    if (s.soundOn !== prev.soundOn) {
      if (s.soundOn) spaceAudio.start(s.volume)
      else spaceAudio.stop()
    }
    if (s.volume !== prev.volume) spaceAudio.setVolume(s.volume)
    if (s.soundOn && s.focus && s.focus !== prev.focus) spaceAudio.chime(hash(s.focus))
  })
  const onVis = () => spaceAudio.setHidden(document.hidden)
  document.addEventListener('visibilitychange', onVis)
  return () => {
    unsub()
    document.removeEventListener('visibilitychange', onVis)
  }
}
