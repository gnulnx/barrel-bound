import { profile, terrain } from './tracks.js'

export const STEP = 1 / 60
export const BASE = 24
const GRAVITY = 24
const DEG = Math.PI / 180
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
export function newBike(id, color) {
  return {
    id,
    color,
    x: 0,
    y: 0,
    lane: id,
    target: id,
    pitch: 0,
    speed: 0,
    vy: 0,
    grounded: true,
    heat: 0,
    lock: 0,
    turbo: false,
    crashed: 0,
    shield: 0,
    burst: 0,
    lap: 1,
    laps: [],
    finish: null,
    event: '',
    seq: 0,
    zone: '',
    aiLaneTime: 0,
  }
}
function effect(b, event) {
  b.seq++
  b.event = event
}
function crash(b) {
  b.crashed = 1.5
  b.speed *= 0.12
  b.burst = 0
  b.turbo = false
  effect(b, 'wipeout')
}
export function landing(b, slope) {
  const angle = Math.abs(Math.atan2(Math.sin(b.pitch - slope), Math.cos(b.pitch - slope))) / DEG
  if (angle > 45 + 1e-8) crash(b)
  else if (angle > 22 + 1e-8) {
    b.speed *= 0.69
    effect(b, 'hard')
  } else {
    b.burst = 0.55
    b.speed *= 1.1
    effect(b, 'clean')
  }
  b.pitch = slope
}
export function changeLane(b, direction) {
  if (!b.crashed && b.finish === null) b.target = clamp(b.target + direction, 0, 3)
}
export function drive(b, input, track, time) {
  if (b.finish !== null) return
  const dt = STEP
  b.shield = Math.max(0, b.shield - dt)
  // Sample the incoming face even when a tick ends exactly at its crest.
  const old = terrain(track, Math.max(0, b.x - 1e-8), b.lane)
  if (b.crashed > 0) {
    b.crashed = Math.max(0, b.crashed - dt)
    b.heat = Math.max(0, b.heat - 12 * dt)
    if (!b.crashed) {
      b.target = b.lane = Math.round(b.lane)
      b.pitch = Math.atan(old.slope)
      b.vy = 0
      b.y = old.height
      b.grounded = true
      b.shield = 1.6
    }
    return
  }
  const nextLane = b.lane + clamp(b.target - b.lane, -dt / 0.15, dt / 0.15)
  // A lane change can clear the shoulder when the wheels are above it.
  if (
    Math.round(nextLane) !== Math.round(b.lane) &&
    terrain(track, b.x, nextLane).height > b.y + 0.35
  )
    b.target = Math.round(b.lane)
  else b.lane = nextLane
  b.turbo = !!input.turbo && !b.lock
  b.heat = clamp(b.heat + (b.lock ? -40 : b.turbo ? 18 : -8) * dt, 0, 100)
  if (b.heat >= 100 && !b.lock) {
    b.lock = 2.5
    b.turbo = false
    effect(b, 'overheat')
  }
  b.burst = Math.max(0, b.burst - dt)
  const max = BASE * (b.turbo ? 1.4 : 1) * (b.burst ? 1.1 : 1)
  const power = !b.lock && (input.gas || b.turbo)
  if (power && b.speed < max) b.speed = Math.min(max, b.speed + dt * (b.turbo ? 14 : 10))
  else
    b.speed = Math.max(
      power ? max : 0,
      b.speed - dt * (b.lock ? 22 : power ? 8 : b.grounded ? 3 : 1),
    )
  b.lock = Math.max(0, b.lock - dt)
  const prevX = b.x
  b.x = Math.min(track.length * 2, b.x + b.speed * dt)
  const ground = terrain(track, b.x, b.lane)
  const slope = Math.atan(ground.slope)
  const wheelie = b.grounded && input.back && b.speed > 2
  let airTime = dt
  if (b.grounded) {
    const tangentVY = b.speed * old.slope
    const drop = old.height > ground.height + 0.1 && old.seg !== ground.seg
    const crest =
      old.seg === ground.seg &&
      ground.seg?.knots &&
      old.faceStart !== ground.faceStart &&
      tangentVY - b.speed * ground.slope > 2
    // Smooth rollers lose contact when their curvature pulls the surface
    // away faster than gravity. On an angular crest the release is exact,
    // even if the front of the next face is crossed on the last mm of a tick.
    const roller =
      old.seg?.type === 'whoops' &&
      b.y + tangentVY * dt - (GRAVITY * dt * dt) / 2 > ground.height + 0.001
    if (drop || (b.speed >= 7 && (crest || roller))) {
      if (crest) {
        const beyond = (b.x % track.length) - ground.seg.x - ground.faceStart
        airTime = clamp(beyond / b.speed, 0, dt)
        b.y = profile(ground.seg, ground.faceStart).height
      }
      b.grounded = false
      b.vy = tangentVY + (wheelie ? 4.5 : old.slope > 0.12 ? 1 : 0)
      effect(b, 'launch')
    }
  }
  if (b.grounded) {
    b.y = ground.height
    b.pitch += (slope + (wheelie ? 0.47 : 0) - b.pitch) * 0.3
  } else {
    const startY = b.y,
      startVY = b.vy
    b.pitch += ((input.back ? 1 : 0) - (input.nose ? 1 : 0)) * 2.7 * airTime
    b.y += b.vy * airTime - (GRAVITY * airTime * airTime) / 2
    b.vy -= GRAVITY * airTime
    if (airTime > 0 && b.y <= ground.height) {
      // A tick can straddle the toe of a landing. Grade the face actually
      // hit, even if the bike ends this step a few centimetres onto the flat.
      let impactSlope = slope
      if (old.slope !== ground.slope) {
        let lo = 0,
          hi = airTime
        for (let i = 0; i < 8; i++) {
          const t = (lo + hi) / 2
          const surface = terrain(track, b.x - b.speed * (airTime - t), b.lane)
          if (startY + startVY * t - (GRAVITY * t * t) / 2 > surface.height) lo = t
          else {
            hi = t
            impactSlope = Math.atan(surface.slope)
          }
        }
      }
      landing(b, impactSlope)
      b.y = ground.height
      b.grounded = true
      b.vy = 0
    }
  }
  const zone = ground.seg && b.grounded ? ground.seg.x + ':' + Math.floor(b.x / track.length) : ''
  if (zone && zone !== b.zone) {
    if (ground.seg.type === 'cool') {
      b.heat = Math.max(0, b.heat - 45)
      effect(b, 'cool')
    }
    if (['mud', 'oil'].includes(ground.seg.type) && !wheelie) {
      b.speed *= 0.5
      effect(b, 'slick')
    }
  }
  b.zone = zone
  if (Math.floor(b.x / track.length) > Math.floor(prevX / track.length)) {
    const crossing =
      time -
      (prevX + b.speed * dt - (Math.floor(prevX / track.length) + 1) * track.length) /
        Math.max(0.001, b.speed)
    b.laps.push(crossing - (b.laps[0] || 0))
    if (b.laps.length === 2) {
      b.finish = crossing
      b.speed = 0
      b.turbo = false
    } else b.lap = 2
  }
}
// Look along the ballistic arc to aim the AI at the face it will touch.
function landingPitch(b, track) {
  for (let t = 1 / 30; t <= 3; t += 1 / 30) {
    const ground = terrain(track, b.x + b.speed * t, b.lane)
    if (b.y + b.vy * t - (GRAVITY * t * t) / 2 <= ground.height) return Math.atan(ground.slope)
  }
  return 0
}
export function aiInput(b, track, time) {
  const ahead = terrain(track, b.x + 5, b.target)
  if (time >= b.aiLaneTime && b.grounded) {
    if (['oil', 'mud'].includes(ahead.seg?.type) || Math.sin(time + b.id * 3) > 0.82)
      changeLane(b, b.target === 3 ? -1 : b.target === 0 || Math.cos(time + b.id) > 0 ? 1 : -1)
    b.aiLaneTime = time + 1.7 + b.id * 0.31
  }
  const targetPitch = b.grounded ? 0 : landingPitch(b, track)
  return {
    gas: true,
    turbo: !b.lock && b.heat < (b.turbo ? 88 : 28) && Math.sin(time * 0.45 + b.id) > -0.65,
    back: b.grounded ? ['mud', 'oil'].includes(ahead.seg?.type) : b.pitch < targetPitch - 0.04,
    nose: !b.grounded && b.pitch > targetPitch + 0.04,
  }
}
export function rivals(bikes, previous) {
  for (const tail of bikes)
    for (const front of bikes) {
      if (
        tail === front ||
        front.crashed ||
        tail.crashed ||
        front.shield ||
        tail.shield ||
        tail.finish !== null ||
        front.finish !== null ||
        Math.abs(tail.y - front.y) > 1 ||
        Math.abs(tail.lane - front.lane) > 0.37
      )
        continue
      const gap = front.x - tail.x
      if (gap < 0.12 || gap > 1.65) continue
      const closed = previous[front.id].x - previous[tail.id].x > 1.65
      const crossed = Math.abs(previous[tail.id].lane - previous[front.id].lane) > 0.37
      if (closed || crossed) {
        crash(front)
        tail.shield = 0.7
      }
    }
}
