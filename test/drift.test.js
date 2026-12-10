import assert from 'node:assert/strict'
import test from 'node:test'
import { directions, DriftRun, sectors } from '../src/lumen/run.js'

function launch() {
  const run = new DriftRun()
  run.phase = 'playing'
  return run
}
function land(run, direction) {
  assert.ok(run.hop(direction))
  for (let i = 0; i < 16; i++) run.step(1 / 60)
}

test('fresh landings chain, charge one pulse and keep relay progress after a lost suit', () => {
  const run = launch()
  for (const direction of ['ne', 'nw', 'ne', 'se']) land(run, direction)
  assert.equal(run.energy, 4)
  assert.equal(run.score, 500)
  const lit = run.lit
  run.meteor = { tile: run.player, time: 0.2, struck: false }
  assert.ok(run.pulse())
  assert.equal(run.energy, 0)
  assert.equal(run.meteor, null)
  assert.ok(run.lit > lit)
  assert.equal(run.pulse(), false)
  const saved = run.lit
  land(run, 'ne')
  assert.equal(run.phase, 'recover')
  assert.equal(run.lives, 2)
  assert.equal(run.player, run.dock)
  assert.equal(run.lit, saved)
})

test('a stationary courier sees a warning before impact and pauses between suits', () => {
  const run = launch()
  for (let life = 3; life > 0; life--) {
    for (let i = 0; i < 330 && !run.meteor; i++) run.step(1 / 60)
    assert.equal(run.meteor.tile, run.dock)
    assert.equal(run.lives, life)
    for (let i = 0; i < 80; i++) run.step(1 / 60)
    assert.equal(run.lives, life - 1)
    assert.equal(run.phase, life > 1 ? 'recover' : 'over')
    const time = run.elapsed
    run.step(10)
    assert.equal(run.elapsed, time)
    if (life > 1) run.phase = 'playing'
  }
})

// Plan on the actual board topology, including one-way landings through gate pairs.
function nextRelay(run) {
  const complete = run.lit === run.tiles.size
  const queue = [{ tile: run.player, first: null }]
  const seen = new Set([run.player])
  for (const { tile, first } of queue) {
    for (const [name, [dx, dy]] of Object.entries(directions)) {
      const target = run.tile(tile.x + dx, tile.y + dy)
      if (!target) continue
      const exit = target.exit || target
      const move = first || name
      if (complete ? exit === run.dock : target.charge < target.max || exit.charge < exit.max)
        return move
      if (!seen.has(exit)) {
        seen.add(exit)
        queue.push({ tile: exit, first: move })
      }
    }
  }
  assert.fail('No route through ' + run.sector.name)
}

test('all five sectors can be lit and docked in a single three-suit flight', () => {
  const run = launch()
  for (const [index, sector] of sectors.entries()) {
    if (index) run.enter(index)
    for (let hops = 0; hops < 180 && run.phase === 'playing'; hops++) {
      run.pulse()
      if (run.phase !== 'playing') break
      land(run, nextRelay(run))
      if (run.phase === 'recover') run.phase = 'playing'
    }
    assert.equal(run.lit, run.tiles.size, sector.name)
    assert.equal(run.player, run.dock)
    assert.equal(run.phase, index === sectors.length - 1 ? 'won' : 'cleared')
  }
  assert.ok(run.lives > 0)
})
