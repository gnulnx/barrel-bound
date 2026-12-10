import { randomUUID } from 'node:crypto'
import { STEP } from '../src/game.js'
import { DriftRun, PULSE_COST } from '../src/lumen/run.js'
import { captureFlight, hopBits } from '../src/lumen/network.js'

export class DriftTable {
  constructor() {
    this.mode = 'lumen'
    this.turn = 0
    this.reset()
  }
  reset() {
    this.match = randomUUID()
    this.run = new DriftRun(2)
    this.notice = ''
    this.transition('waiting')
  }
  transition(phase) {
    this.phase = phase
    this.turn++
    this.inputs = [0, 1].map(() => ({ mask: 0, held: null, tap: null, pulse: false }))
  }
  start() {
    this.transition('ready')
  }
  pause() {
    if (this.phase === 'playing') this.transition('paused')
  }
  command(seat, msg) {
    if (!this.inputs[seat] || msg.match !== this.match || msg.turn !== this.turn) return false
    if (msg.type === 'play' && ['ready', 'paused', 'cleared'].includes(this.phase)) {
      if (this.phase === 'cleared') this.run.enter(this.run.index + 1)
      this.run.phase = 'playing'
      this.notice = ''
      this.transition('playing')
      return true
    }
    if (this.phase !== 'playing') return false
    if (msg.type === 'pause') {
      this.pause()
      return true
    }
    if (msg.type !== 'keys' || !Number.isInteger(msg.mask) || msg.mask < 0 || msg.mask > 31)
      return false
    const input = this.inputs[seat]
    const dir = Object.keys(hopBits).find((name) => msg.mask & hopBits[name]) || null
    if (dir && dir !== input.held) input.tap = dir
    if (msg.mask & 16 && !(input.mask & 16) && this.run.energy === PULSE_COST) input.pulse = true
    input.mask = msg.mask
    input.held = dir
    return true
  }
  step() {
    if (this.phase !== 'playing') return
    for (const [seat, input] of this.inputs.entries()) {
      if (this.run.couriers[seat].jump) continue
      if (input.pulse) {
        this.run.pulse(seat)
        input.pulse = false
      }
      const dir = input.tap || input.held
      if (dir) this.run.hop(dir, seat)
      input.tap = null
    }
    this.run.step(STEP)
    if (this.run.phase === 'cleared') this.transition('cleared')
    if (this.run.phase === 'won') this.transition('finished')
  }
  snapshot(online) {
    const offline = this.phase !== 'waiting' && !online.every(Boolean)
    return {
      type: 'state',
      mode: this.mode,
      match: this.match,
      turn: this.turn,
      phase: offline ? 'offline' : this.phase,
      seats: online.map((connected) => ({ connected })),
      notice: this.notice,
      flight: captureFlight(this.run),
      events: this.run.events.splice(0),
    }
  }
}
