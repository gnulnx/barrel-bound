// Coordinates follow the two diagonal axes of the relay deck.
export const directions = {
  nw: [-1, 0],
  ne: [0, -1],
  sw: [0, 1],
  se: [1, 0],
}

export const sectors = [
  {
    name: 'Apricot Anchorage',
    hint: 'Light every relay, then hop back onto the gold dock.',
    map: ['.ooo.', 'ooooo', 'oo@oo', '.ooo.', '..o..'],
    tint: 0,
    glow: '#8dffe1',
    storm: 4.8,
  },
  {
    name: 'Ribbon Narrows',
    hint: 'Jump onto a violet gate to cross to its twin.',
    map: ['..ooG.', '.ooo..', 'oo@ooo', 'o...oo', 'Goooo.'],
    tint: 32,
    glow: '#ffcf7c',
    storm: 4.2,
  },
  {
    name: 'Glass Orchard',
    hint: 'Relays with two bars need two charges. A pulse counts as one.',
    map: ['.o2o.', 'oo.oo', 'o2@2o', '.ooo.', 'o2.2o', 'ooooo'],
    tint: 305,
    glow: '#beff9d',
    storm: 3.8,
  },
  {
    name: 'The Broken Loom',
    hint: 'Stay clear of the red-eyed patrol. A pulse stuns it for three seconds.',
    map: ['oG..oo', 'o2oo2o', '.o.oo.', 'oo@.oo', 'o..o2G', 'ooooo.'],
    patrol: [
      [1, 1],
      [3, 1],
      [4, 2],
      [4, 4],
      [2, 5],
      [1, 3],
    ],
    tint: 75,
    glow: '#99f4fc',
    storm: 3.4,
  },
  {
    name: 'Afterglow Crown',
    hint: 'Cross the gate pair, avoid the patrol and bring the crown online.',
    map: ['..o2o..', '.GoooG.', 'o2o.o2o', 'oo2@2oo', '.o...o.', '.o2o2o.', '..ooo..'],
    patrol: [
      [2, 1],
      [4, 1],
      [5, 3],
      [5, 5],
      [3, 6],
      [1, 5],
      [1, 3],
    ],
    tint: 340,
    glow: '#a4fff2',
    storm: 3,
  },
]

const key = (x, y) => x + ',' + y
export const HOP_TIME = 0.25
export const PULSE_COST = 4

export class DriftRun {
  constructor(crewSize = 1) {
    this.crewSize = crewSize
    this.score = 0
    this.lives = 3
    this.enter(0)
    this.phase = 'ready'
  }

  enter(index) {
    this.index = index
    this.sector = sectors[index]
    this.tiles = new Map()
    const gates = []
    this.sector.map.forEach((row, y) =>
      [...row].forEach((kind, x) => {
        if (kind === '.') return
        const tile = {
          x,
          y,
          kind,
          max: kind === '2' ? 2 : 1,
          charge: kind === '@' ? 1 : 0,
          flash: 0,
        }
        this.tiles.set(key(x, y), tile)
        if (kind === '@') this.dock = tile
        if (kind === 'G') gates.push(tile)
      }),
    )
    if (gates.length === 2) {
      gates[0].exit = gates[1]
      gates[1].exit = gates[0]
    }
    this.patrol = (this.sector.patrol || []).map(([x, y]) => this.tile(x, y))
    this.patrolTime = 0
    this.stun = 0
    this.couriers = Array.from({ length: this.crewSize }, () => ({
      tile: this.dock,
      jump: null,
      protected: 1,
    }))
    this.stormTarget = 0
    this.combo = 0
    this.energy = 0
    this.meteor = null
    this.nextStorm = this.sector.storm
    this.ripple = null
    this.elapsed = 0
    this.phase = 'playing'
    this.events = []
  }

  get lit() {
    let count = 0
    for (const tile of this.tiles.values()) if (tile.charge === tile.max) count++
    return count
  }

  tile(x, y) {
    return this.tiles.get(key(x, y))
  }

  get drone() {
    if (!this.patrol.length) return null
    const beat = this.patrolTime / 1.6
    const index = Math.floor(beat)
    const from = this.patrol[index % this.patrol.length]
    const to = this.patrol[(index + 1) % this.patrol.length]
    const progress = Math.max(0, (beat - index - 0.65) / 0.35)
    return {
      x: from.x + (to.x - from.x) * progress,
      y: from.y + (to.y - from.y) * progress,
      guarding: progress === 0 && !this.stun ? from : null,
      next: to,
    }
  }

  get player() {
    return this.couriers[0].tile
  }
  get jump() {
    return this.couriers[0].jump
  }

  hop(direction, seat = 0) {
    const courier = this.couriers[seat]
    if (
      this.phase !== 'playing' ||
      !courier ||
      courier.jump ||
      !Object.hasOwn(directions, direction)
    )
      return false
    const [dx, dy] = directions[direction]
    const x = courier.tile.x + dx,
      y = courier.tile.y + dy
    const target = this.tile(x, y)
    if (!target && this.crewSize > 1) return false
    courier.jump = { from: courier.tile, to: target || { x, y }, elapsed: 0 }
    this.events.push('hop')
    return true
  }

  light(tile, byHop) {
    if (!tile || tile.charge >= tile.max) return false
    tile.charge++
    tile.flash = 0.5
    if (byHop) {
      this.combo = Math.min(8, this.combo + 1)
      this.energy = Math.min(PULSE_COST, this.energy + 1)
    }
    this.score += byHop ? 50 * this.combo : 50
    return true
  }

  pulse(seat = 0) {
    const courier = this.couriers[seat]
    if (this.phase !== 'playing' || !courier || courier.jump || this.energy < PULSE_COST)
      return false
    this.energy = 0
    for (const [dx, dy] of Object.values(directions)) {
      this.light(this.tile(courier.tile.x + dx, courier.tile.y + dy), false)
    }
    this.meteor = null
    this.nextStorm = this.sector.storm
    this.stun = 3
    this.ripple = { at: courier.tile, time: 0.5 }
    this.events.push('pulse')
    this.checkDock(courier)
    return true
  }

  checkDock(courier) {
    if (courier.tile !== this.dock || this.lit !== this.tiles.size) return
    this.score += 500 + this.lives * 100
    this.phase = this.index === sectors.length - 1 ? 'won' : 'cleared'
    this.events.push('clear')
  }

  hit(courier) {
    if (this.crewSize === 1) this.lives--
    this.combo = 0
    courier.jump = null
    courier.tile = this.dock
    this.meteor = null
    courier.protected = 1.2
    this.nextStorm = this.sector.storm
    if (this.crewSize === 1) this.phase = this.lives ? 'recover' : 'over'
    this.events.push(this.lives ? 'hit' : 'over')
  }

  land(courier, destination) {
    courier.jump = null
    if (!destination.kind) {
      this.hit(courier)
      return
    }
    courier.tile = destination
    if (!this.light(destination, true)) this.combo = 0
    if (destination.exit) {
      courier.tile = destination.exit
      this.light(courier.tile, false)
      this.events.push('gate')
    } else if (this.combo) this.events.push('light')
    this.checkDock(courier)
  }

  step(dt) {
    if (this.phase !== 'playing') return
    this.elapsed += dt
    for (const tile of this.tiles.values()) tile.flash = Math.max(0, tile.flash - dt)
    if (this.ripple && (this.ripple.time -= dt) <= 0) this.ripple = null
    for (const courier of this.couriers) {
      courier.protected = Math.max(0, courier.protected - dt)
      if (courier.jump) {
        courier.jump.elapsed += dt
        if (courier.jump.elapsed >= HOP_TIME) this.land(courier, courier.jump.to)
        if (this.phase !== 'playing') return
      }
    }
    if (this.phase !== 'playing') return
    if (this.stun > 0) this.stun = Math.max(0, this.stun - dt)
    else this.patrolTime += dt
    const guarding = this.drone?.guarding
    for (const courier of this.couriers) {
      if (guarding === courier.tile && !courier.jump && !courier.protected) this.hit(courier)
    }
    if (this.phase !== 'playing') return
    if (this.meteor) {
      const storm = this.meteor
      storm.time -= dt
      if (storm.time <= 0 && !storm.struck) {
        storm.struck = true
        this.events.push('impact')
      }
      for (const courier of this.couriers) {
        if (storm.struck && !courier.jump && courier.tile === storm.tile && !courier.protected)
          this.hit(courier)
      }
      if (storm.time < -0.48) this.meteor = null
    } else if ((this.nextStorm -= dt) <= 0) {
      const target = this.couriers[this.stormTarget++ % this.crewSize]
      this.meteor = {
        tile: target.jump?.to.kind ? target.jump.to : target.tile,
        time: 1.15,
        struck: false,
      }
      this.nextStorm = this.sector.storm
      this.events.push('warning')
    }
  }
}
