import { bearing, distance, lie } from './course.js'
export const clubs = [
  { name: 'Driver', yards: 250, loft: 0.18 },
  { name: '3 Wood', yards: 215, loft: 0.21 },
  { name: '5 Iron', yards: 175, loft: 0.28 },
  { name: '8 Iron', yards: 135, loft: 0.32 },
  { name: 'Wedge', yards: 85, loft: 0.42 },
  { name: 'Putter', yards: 24, loft: 0 },
]
export function range(h, p, club) {
  const surface = lie(h, p)
  return (
    club.yards *
    (surface === 'Bunker'
      ? club.name === 'Wedge'
        ? 0.88
        : 0.5
      : surface === 'Rough'
        ? 0.82
        : 1)
  )
}
// Wind is stable over a hole, so both players face the same conditions.
function newWind() {
  return { heading: Math.random() * 2 * Math.PI, mph: 5 + Math.floor(Math.random() * 14) }
}
export function windAt(round) {
  if (round.wind) return round.wind
  const index = round.hole % 6
  return {
    heading: ([75, -40, 143, 12, -109, 51][index] * Math.PI) / 180,
    mph: [6, 4, 9, 7, 5, 8][index],
  }
}
export function setupShot(h, p) {
  const d = distance(p, h.pin)
  let i = clubs.findLastIndex((c) => range(h, p, c) >= d)
  if (lie(h, p) === 'Green') i = 5
  return { aim: bearing(p, h.pin), club: Math.max(i, 0) }
}
export function newRound(course, count = 1) {
  return {
    hole: 0,
    active: 0,
    turn: 0,
    stage: 'play',
    last: '',
    wind: newWind(),
    players: Array.from({ length: count }, () => ({
      ball: { ...course.holes[0].tee },
      strokes: 0,
      scores: [],
      done: false,
    })),
  }
}
export function sampleShot(s, f) {
  const t = Math.max(0, Math.min(1, f))
  const progress = s.putt
    ? 1 - (1 - t) ** 1.5
    : t < 0.78
      ? (t / 0.78) * 0.91
      : 0.91 + 0.09 * (1 - (1 - (t - 0.78) / 0.22) ** 2)
  return {
    x: s.from.x + (s.to.x - s.from.x) * progress,
    z: s.from.z + (s.to.z - s.from.z) * progress,
    y: s.putt
      ? 0
      : t <= 0.78
        ? s.height * 4 * (t / 0.78) * (1 - t / 0.78)
        : s.height * 0.085 * Math.sin(((t - 0.78) / 0.22) * Math.PI),
  }
}
export function takeShot(course, r, input) {
  const { aim, club, power, timing = 0 } = input
  if (
    r.stage !== 'play' ||
    !Number.isFinite(aim) ||
    !Number.isInteger(club) ||
    !clubs[club] ||
    !Number.isFinite(power) ||
    power <= 0 ||
    power > 1 ||
    !Number.isFinite(timing) ||
    Math.abs(timing) > 1
  )
    return null
  const h = course.holes[r.hole],
    p = r.players[r.active],
    from = { ...p.ball }
  const miss = Math.sign(timing) * Math.max(0, Math.abs(timing) - 0.14) / 0.86
  const direction = aim + miss * (club === 5 ? .16 : .32)
  const length = range(h, from, clubs[club]) * power * (1 - Math.abs(miss) * .25)
  const to = {
    x: from.x + Math.sin(direction) * length,
    z: from.z - Math.cos(direction) * length,
  }
  const wind = windAt(r),
    drift = length * clubs[club].loft * wind.mph * 0.032
  to.x += Math.sin(wind.heading) * drift
  to.z -= Math.cos(wind.heading) * drift
  const s = {
    from,
    to,
    putt: club === 5,
    height: length * clubs[club].loft,
    duration: club === 5 ? 850 : 1350 + length * 4,
    aim: direction,
  }
  // Sample the rolling segment so a putt can cross the lip and a low shot can strike a tree.
  let sunk = false,
    penalty = false,
    tree = false
  const steps = Math.max(8, Math.ceil(length * 2))
  for (let i = 1; i <= steps; i++) {
    const q = sampleShot(s, i / steps)
    if (
      q.y < 0.4 &&
      distance(q, h.pin) < 0.9 &&
      (!s.putt || distance(q, to) < 6)
    ) {
      Object.assign(to, h.pin)
      sunk = true
      break
    }
    if (q.y < 0.5 && lie(h, q) === 'Water') {
      Object.assign(to, { x: q.x, z: q.z })
      penalty = true
      break
    }
    if (
      q.y < 9 &&
      h.trees.some((v) => distance(from, v) > 2 && distance(q, v) < 1.45)
    ) {
      Object.assign(to, { x: q.x, z: q.z })
      tree = true
      break
    }
  }
  if (Math.abs(to.x) > 212 || to.z > 78 || to.z < -590) penalty = true
  p.strokes = Math.min(12, p.strokes + (penalty ? 2 : 1))
  p.ball = penalty ? from : { ...to }
  p.done = sunk || p.strokes >= 12
  r.last = sunk
    ? 'Holed in ' + p.strokes
    : p.done
      ? 'Picked up at 12 strokes'
      : penalty
        ? 'Penalty · one stroke and a drop'
        : tree
          ? 'Clipped a tree'
          : Math.round(distance(from, to)) + ' yd · ' + lie(h, to)
  if (!sunk && !p.done && !penalty && !tree && input.timing !== undefined)
    r.last = (miss < 0 ? 'Early' : miss > 0 ? 'Late' : 'Clean strike') + ' · ' + r.last
  if (p.done) p.scores.push(p.strokes)
  const next = (r.active + 1) % r.players.length
  if (r.players.every((v) => v.done)) r.stage = 'card'
  else if (!r.players[next].done) r.active = next
  r.turn++
  return s
}
export function nextHole(c, r) {
  if (r.stage !== 'card') return false
  if (r.hole + 1 === c.holes.length) {
    r.stage = 'finished'
    return true
  }
  r.hole++
  r.turn++
  r.active = 0
  r.stage = 'play'
  r.last = ''
  r.wind = newWind()
  for (const p of r.players)
    Object.assign(p, {
      ball: { ...c.holes[r.hole].tee },
      strokes: 0,
      done: false,
    })
  return true
}
