import { isCoastal } from './cove.js'
import { coastline, lie } from './course.js'

// The editor and the player's yardage map use the same world-to-paper transform.
export function drawMap(canvas, h, ball = null, full = false) {
  const c = canvas.getContext('2d'),
    w = canvas.width,
    k = canvas.height
  const points = [
    h.tee,
    ...h.fairway,
    h.pin,
    ...h.water,
    ...h.bunkers,
    ...h.trees,
    ...(h.terrain ?? []).flatMap((p) => [
      { x: p.x - p.rx, z: p.z - p.rz },
      { x: p.x + p.rx, z: p.z + p.rz },
    ]),
  ]
  const xs = points.map((p) => p.x),
    zs = points.map((p) => p.z)
  if (ball) {
    xs.push(ball.x)
    zs.push(ball.z)
  }
  const left = full ? -190 : Math.min(...xs) - 32,
    right = full ? 190 : Math.max(...xs) + 32
  const top = full ? -565 : Math.min(...zs) - 30,
    bottom = full ? 60 : Math.max(...zs) + 30
  const scale = Math.min(w / (right - left), k / (bottom - top))
  const ox = (w - scale * (right - left)) / 2 - left * scale,
    oz = (k - scale * (bottom - top)) / 2 - top * scale
  const X = (p) => ox + p.x * scale,
    Z = (p) => oz + p.z * scale
  c.fillStyle = '#234c3f'
  c.fillRect(0, 0, w, k)
  const edge = coastline(h)
  c.fillStyle = '#528e94'
  c.beginPath()
  c.moveTo(w, 0)
  for (let py = 0; py <= k; py += 2) {
    c.lineTo(ox + edge.shoreAt((py - oz) / scale) * scale, py)
  }
  c.lineTo(w, k)
  c.fill()
  c.beginPath()
  c.moveTo(0, 0)
  for (let px = 0; px <= w; px += 2) {
    c.lineTo(px, oz + edge.landEnd((px - ox) / scale) * scale)
  }
  c.lineTo(w, 0)
  c.fill()
  if (full) {
    c.strokeStyle = '#ffffff13'
    c.lineWidth = 1
    c.beginPath()
    for (let x = -200; x <= 200; x += 25) {
      c.moveTo(X({ x }), 0)
      c.lineTo(X({ x }), k)
    }
    for (let z = -575; z <= 75; z += 25) {
      c.moveTo(0, Z({ z }))
      c.lineTo(w, Z({ z }))
    }
    c.stroke()
  }
  if (isCoastal(h)) {
    // Sample actual playable contours, including the waist of the green.
    const fills = { Fairway: '#779960', Green: '#c3de82', Bunker: '#e5c48b' }
    for (let y = 0; y < k; y++) {
      for (let x = 0; x < w; x++) {
        const key = lie(h, { x: (x - ox) / scale, z: (y - oz) / scale }, edge)
        if (!fills[key]) continue
        c.fillStyle = fills[key]
        c.fillRect(x, y, 1, 1)
      }
    }
  } else {
    c.lineWidth = 42 * scale
    c.strokeStyle = '#779960'
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.beginPath()
    ;[h.tee, ...h.fairway, h.pin].forEach((p, i) =>
      i ? c.lineTo(X(p), Z(p)) : c.moveTo(X(p), Z(p)),
    )
    c.stroke()
  }
  for (const p of h.terrain ?? []) {
    const x = X(p), z = Z(p)
    c.save()
    c.strokeStyle = p.kind === 'valley' ? '#a5d8ee' : p.kind === 'rolls' ? '#fcda82' : '#fff0ba'
    c.lineWidth = full ? 1.4 : 1.1
    if (p.kind === 'valley') c.setLineDash([4, 3])
    c.globalAlpha = full ? 0.8 : 0.55
    for (const radius of full ? [1, 0.72, 0.43] : [1, 0.57]) {
      c.beginPath()
      c.ellipse(x, z, p.rx * scale * radius, p.rz * scale * radius, 0, 0, 2 * Math.PI)
      c.stroke()
    }
    if (full) {
      c.fillStyle = c.strokeStyle
      c.font = 'bold 12px monospace'
      c.textAlign = 'center'
      const symbol = p.kind === 'valley' ? '−' : p.kind === 'rolls' ? '±' : '+'
      c.fillText(symbol + p.height, x, z - 6)
    }
    c.restore()
  }
  function oval(p, rx, rz, color) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(X(p), Z(p), rx * scale, rz * scale, 0, 0, Math.PI * 2)
    c.fill()
  }
  if (!isCoastal(h)) {
    for (const p of h.bunkers) oval(p, p.rx, p.rz, '#e5c48b')
    oval(h.pin, 15, 15, '#b9cc80')
  }
  for (const p of h.water) oval(p, p.rx, p.rz, '#65a9ae')
  for (const p of h.trees) {
    oval(p, 4, 4, '#132f24')
    oval({ x: p.x - 1, z: p.z - 1 }, 2.5, 2.5, '#54784c')
  }
  oval(h.tee, 5, 5, '#e6dbab')
  if (full) for (const p of h.fairway) oval(p, 2.1, 2.1, '#d9e3b5')
  const x = X(h.pin),
    z = Z(h.pin),
    flag = full ? 18 : 10
  c.strokeStyle = '#fff3d5'
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(x, z)
  c.lineTo(x, z - flag)
  c.stroke()
  c.fillStyle = '#eebe58'
  c.beginPath()
  c.moveTo(x, z - flag)
  c.lineTo(x + flag * 0.8, z - flag * 0.75)
  c.lineTo(x, z - flag * 0.5)
  c.fill()
  if (ball) {
    c.fillStyle = 'white'
    c.beginPath()
    c.arc(X(ball), Z(ball), 4, 0, 2 * Math.PI)
    c.fill()
  }
  if (full) {
    c.fillStyle = '#e7e3c5'
    c.font = '13px monospace'
    c.fillText('N ↑', 18, 26)
    c.fillText('25 YD GRID', 18, k - 18)
  }
  return (px, py) => ({
    x: Math.max(-180, Math.min(180, Math.round((px - ox) / scale))),
    z: Math.max(-550, Math.min(45, Math.round((py - oz) / scale))),
  })
}
