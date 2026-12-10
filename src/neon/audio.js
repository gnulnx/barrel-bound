export class MotorAudio {
  muted = false
  async unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (!Ctx) return
      this.ctx = new Ctx()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.muted ? 0 : 0.35
      this.master.connect(this.ctx.destination)
      const voice = (type) => {
        const osc = this.ctx.createOscillator(),
          amp = this.ctx.createGain()
        osc.type = type
        amp.gain.value = 0
        osc.connect(amp)
        amp.connect(this.master)
        osc.start()
        return { osc, amp }
      }
      this.motor = voice('triangle')
      this.whine = voice('sine')
      this.warning = 0
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume()
  }
  mute() {
    this.muted = !this.muted
    if (this.ctx)
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.35, this.ctx.currentTime, 0.02)
  }
  tone(hz, end, duration, type = 'sine', at = 0, gain = 0.32) {
    if (!this.ctx || this.muted) return
    const t = this.ctx.currentTime + at,
      osc = this.ctx.createOscillator(),
      amp = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + duration)
    amp.gain.setValueAtTime(0.001, t)
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.009)
    amp.gain.exponentialRampToValueAtTime(0.001, t + duration)
    osc.connect(amp)
    amp.connect(this.master)
    osc.start(t)
    osc.stop(t + duration + 0.01)
    osc.onended = () => {
      osc.disconnect()
      amp.disconnect()
    }
  }
  effect(type) {
    if (type === 'launch') this.tone(130, 390, 0.18, 'triangle')
    if (type === 'clean') {
      this.tone(660, 660, 0.12)
      this.tone(990, 990, 0.18, 'sine', 0.1)
    }
    if (type === 'cool') {
      this.tone(1350, 680, 0.15)
      this.tone(920, 440, 0.22, 'sine', 0.09)
    }
    if (type === 'wipeout') {
      this.tone(160, 23, 0.42, 'sawtooth')
      this.tone(490, 46, 0.19, 'square', 0.03, 0.12)
    }
    if (type === 'hard') this.tone(90, 34, 0.12, 'triangle')
    if (type === 'go' || type === 'count')
      this.tone(
        type === 'go' ? 960 : 480,
        type === 'go' ? 960 : 480,
        type === 'go' ? 0.48 : 0.14,
        'square',
        0,
        0.16,
      )
  }
  frame(b) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.motor.osc.frequency.setTargetAtTime(38 + (b?.speed || 0) * 3.3, t, 0.075)
    this.motor.amp.gain.setTargetAtTime(b && !b.crashed && !b.lock ? 0.18 : 0, t, 0.06)
    this.whine.osc.frequency.setTargetAtTime(195 + (b?.speed || 0) * 5, t, 0.07)
    this.whine.amp.gain.setTargetAtTime(b?.turbo ? 0.09 : 0, t, 0.06)
    if (b && b.heat > 80 && !b.lock && t >= this.warning) {
      this.tone(760, 760, 0.08, 'square', 0, 0.12)
      this.warning = t + 0.5
    }
  }
}
