/** Alle Geräusche entstehen im Code mit der Web Audio API. Atmo und Effekte sind getrennt schaltbar. */
export type Effect = 'grip' | 'move' | 'mat' | 'block' | 'tap' | 'done' | 'breath' | 'gong' | 'point'

export class Sound {
  private ctx: AudioContext | null = null
  private atmoBus!: GainNode
  private fxBus!: GainNode
  private noise!: AudioBuffer
  private atmoOn = true
  private fxOn = true
  private drip = 0

  constructor() {
    // Safari gibt Ton erst nach einer Berührung frei
    const wake = (): void => {
      if (!this.ctx) this.build()
      if (this.ctx?.state !== 'running') void this.ctx?.resume().catch(() => {})
    }
    for (const type of ['pointerup', 'touchend', 'keydown']) addEventListener(type, wake, { passive: true })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.ctx?.suspend().catch(() => {})
      else void this.ctx?.resume().catch(() => {})
    })
  }

  setAtmo(on: boolean): void { this.atmoOn = on; this.fade(this.atmoBus, on ? 1 : 0) }
  setEffects(on: boolean): void { this.fxOn = on; this.fade(this.fxBus, on ? 1 : 0) }

  private fade(bus: GainNode | undefined, v: number): void {
    if (bus && this.ctx) bus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2)
  }

  private build(): void {
    try { this.ctx = new AudioContext() } catch { return }
    const c = this.ctx
    const master = c.createDynamicsCompressor()
    master.threshold.value = -14
    master.connect(c.destination)
    this.atmoBus = c.createGain(); this.atmoBus.gain.value = this.atmoOn ? 1 : 0; this.atmoBus.connect(master)
    this.fxBus = c.createGain(); this.fxBus.gain.value = this.fxOn ? 1 : 0; this.fxBus.connect(master)
    this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const d = this.noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1

    // Tiefer Raumton, der ganz langsam atmet
    const low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 190; low.Q.value = 0.8
    const drone = c.createGain(); drone.gain.value = 0.055
    low.connect(drone).connect(this.atmoBus)
    for (const [f, type, v] of [[55, 'sine', 1], [55.4, 'triangle', 0.5], [82.6, 'sine', 0.5], [110.5, 'triangle', 0.16]] as const) {
      const o = c.createOscillator(), g = c.createGain()
      o.type = type; o.frequency.value = f; g.gain.value = v
      o.connect(g).connect(low); o.start()
    }
    const lfo = c.createOscillator(), depth = c.createGain()
    lfo.frequency.value = 0.06; depth.gain.value = 0.02
    lfo.connect(depth).connect(drone.gain); lfo.start()
    // Glühbirne
    const bulb = c.createOscillator(), bulbF = c.createBiquadFilter(), bulbG = c.createGain()
    bulb.type = 'sawtooth'; bulb.frequency.value = 100; bulbF.type = 'bandpass'; bulbF.frequency.value = 400; bulbF.Q.value = 1.4; bulbG.gain.value = 0.004
    bulb.connect(bulbF).connect(bulbG).connect(this.atmoBus); bulb.start()
    this.drip = c.currentTime + 4
  }

  /** Aus der Spielschleife: lässt ab und zu Wasser tropfen */
  update(): void {
    const c = this.ctx
    if (!c || c.state !== 'running' || !this.atmoOn || c.currentTime < this.drip) return
    const t = c.currentTime, f = 900 + Math.random() * 700
    this.tone(f, f * 1.7, 0.07, 0.028, t, this.atmoBus)
    this.tone(f * 0.9, f * 1.5, 0.06, 0.01, t + 0.17, this.atmoBus)
    this.drip = t + 7 + Math.random() * 13
  }

  private tone(from: number, to: number, time: number, volume: number, at: number, bus: AudioNode, type: OscillatorType = 'sine'): void {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + time)
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(volume, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + time)
    o.connect(g).connect(bus)
    o.start(at); o.stop(at + time + 0.02)
  }

  private hiss(type: BiquadFilterType, from: number, to: number, time: number, volume: number, at: number, attack = 0.005, q = 1): void {
    const c = this.ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = this.noise; s.loop = true
    f.type = type; f.Q.value = q
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + time)
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(volume, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + time)
    s.connect(f).connect(g).connect(this.fxBus)
    s.start(at, Math.random()); s.stop(at + time + 0.02)
  }

  play(e: Effect, delay = 0): void {
    const c = this.ctx
    if (!c || c.state !== 'running' || !this.fxOn) return
    const t = c.currentTime + delay, v = 0.85 + Math.random() * 0.3
    if (e === 'grip') { this.hiss('bandpass', 2300, 1300, 0.09, 0.32 * v, t, 0.004, 1.2); this.hiss('bandpass', 1500, 900, 0.07, 0.16, t + 0.06) }
    if (e === 'move') this.hiss('bandpass', 420, 1100, 0.34, 0.13 * v, t, 0.12, 0.8)
    if (e === 'mat') { this.tone(105, 44, 0.2, 0.5 * v, t, this.fxBus); this.hiss('lowpass', 900, 180, 0.17, 0.4 * v, t) }
    if (e === 'block') { this.tone(150, 80, 0.12, 0.3, t, this.fxBus, 'triangle'); this.hiss('bandpass', 700, 300, 0.1, 0.2, t) }
    if (e === 'tap') for (let i = 0; i < 4; i++) { this.tone(190, 85, 0.07, 0.34, t + i * 0.19, this.fxBus); this.hiss('lowpass', 1900, 500, 0.06, 0.3, t + i * 0.19) }
    if (e === 'breath') this.hiss('bandpass', 520, 900, 0.55, 0.05 * v, t, 0.22, 0.7)
    if (e === 'done') { this.tone(523, 523, 0.32, 0.07, t, this.fxBus, 'triangle'); this.tone(784, 784, 0.5, 0.06, t + 0.1, this.fxBus, 'triangle') }
    if (e === 'point') this.tone(660, 660, 0.25, 0.07, t, this.fxBus, 'triangle')
    if (e === 'gong') for (const [f, g] of [[196, 0.22], [293, 0.1], [411, 0.07], [587, 0.04]]) this.tone(f, f * 0.995, 1.9, g, t, this.fxBus)
  }
}
