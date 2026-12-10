import { HOP_TIME } from './run.js'

function polygon(ctx, points, fill, stroke) {
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}

function oval(ctx, x, y, rx, ry, color, tilt = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

function diamond(ctx, width, depth, color, edge) {
  polygon(
    ctx,
    [
      [0, -depth],
      [width, 0],
      [0, depth],
      [-width, 0],
    ],
    color,
    edge,
  )
}

function tileFace(ctx, tile, glow, time, docking) {
  const lit = tile.charge === tile.max
  const dock = tile.kind === '@',
    gate = tile.kind === 'G'
  const accent = dock ? '#ffd081' : gate ? '#d6a1ff' : glow
  const top = [
    [-47, -1],
    [-5, -22],
    [5, -22],
    [47, -1],
    [47, 2],
    [5, 22],
    [-5, 22],
    [-47, 2],
  ]
  const depth = 24 + ((tile.x * 3 + tile.y * 7) % 11)
  ctx.lineWidth = 1.2
  polygon(
    ctx,
    [
      [-47, 1],
      [0, 20],
      [0, depth + 21],
      [-38, depth + 3],
      [-47, depth - 6],
    ],
    '#374059',
    '#202738',
  )
  polygon(
    ctx,
    [
      [0, 20],
      [47, 1],
      [47, depth - 6],
      [34, depth + 6],
      [0, depth + 21],
    ],
    '#222e45',
    '#182638',
  )
  polygon(
    ctx,
    [
      [-47, 5],
      [0, 25],
      [0, 29],
      [-47, 9],
    ],
    '#967457',
  )
  polygon(
    ctx,
    [
      [0, 25],
      [47, 5],
      [47, 9],
      [0, 29],
    ],
    '#705c53',
  )
  // Vented chassis with narrow illuminated contacts along the leading edge.
  for (let i = 0; i < 3; i++) {
    const x = 12 + i * 8,
      y = 26 - x * 0.44
    polygon(
      ctx,
      [
        [x, y],
        [x + 4, y - 2],
        [x + 4, y + 3],
        [x, y + 5],
      ],
      lit ? accent : '#607383',
    )
  }
  const metal = ctx.createLinearGradient(-30, -20, 30, 22)
  metal.addColorStop(0, dock ? '#ffdb9b' : '#c4c2b4')
  metal.addColorStop(0.45, dock ? '#e0b273' : '#9999a5')
  metal.addColorStop(1, dock ? '#ab804c' : '#68778a')
  polygon(ctx, top, metal, '#dfc398')
  diamond(ctx, 40, 18.3, lit ? '#354f58' : '#4e5266', '#464959')
  diamond(ctx, 32, 14.5, lit ? accent : '#696b7f', lit ? '#e4fff6' : '#9a98a7')
  if (lit) {
    diamond(ctx, 24, 10.6, dock ? '#efb061' : '#64a8a8')
    if (!dock) {
      const phase = (time * 0.55 + tile.x * 0.73 + tile.y * 0.31) % 1
      ctx.globalAlpha = (1 - phase) * 0.72
      oval(ctx, Math.sin(phase * 5) * 4, -4 - phase * 16, 1.5, 2, glow)
      ctx.globalAlpha = 1
    }
  }
  if (tile.kind === '2') {
    for (const side of [-1, 1]) {
      const x = side * 8
      polygon(
        ctx,
        [
          [x - 6, 1],
          [x + 2, -4],
          [x + 6, -2],
          [x - 2, 3],
        ],
        tile.charge >= (side < 0 ? 1 : 2) ? '#ffffce' : '#292d45',
      )
    }
  } else if (dock) {
    diamond(ctx, 14, 7, '#6f5333')
    diamond(ctx, 7, 3.5, '#ffeaba')
  } else if (gate) {
    ctx.strokeStyle = '#f5dbff'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(0, -1, 18, 7, 0, 0, Math.PI * 2)
    ctx.stroke()
    for (let i = 0; i < 4; i++) {
      const a = time * 2 + (i * Math.PI) / 2
      oval(ctx, Math.cos(a) * 18, Math.sin(a) * 6 - 6, 2.2, 2.2, '#ecc9ff')
    }
  } else {
    diamond(ctx, 5, 2.4, lit ? '#e2fff1' : '#c0bcc5')
  }
  if (tile.flash > 0) {
    ctx.globalAlpha = tile.flash * 0.9
    diamond(ctx, 39, 18, '#fff6c6')
    ctx.globalAlpha = 1
  }
  if (dock && docking) {
    const beam = ctx.createLinearGradient(0, -80, 0, 0)
    beam.addColorStop(0, '#ffe29800')
    beam.addColorStop(1, '#ffe29888')
    ctx.fillStyle = beam
    ctx.fillRect(-10, -80, 20, 80)
  }
}

function courier(ctx, time, jumping, facing, seat) {
  ctx.save()
  ctx.scale(facing, 1)
  const bob = Math.sin(time * 3) * 1.3
  ctx.translate(0, bob)
  // Boots, antenna fins and fluttering scarf are drawn behind the enamel shell.
  oval(ctx, -9, -4 - jumping * 5, 7, 4.7, '#303449', -0.18)
  oval(ctx, 8, -3 + jumping * 2, 7.5, 4.5, '#eee0bc', 0.1)
  oval(ctx, -1, -15, 12, 13, '#c9af8d', -0.1)
  oval(ctx, 2, -16, 10, 10, '#f2debc')
  polygon(
    ctx,
    [
      [-8, -23],
      [-24, -22 + Math.sin(time * 7) * 3],
      [-36, -28 + Math.sin(time * 7 - 1) * 4],
      [-29, -17],
      [-12, -17],
    ],
    seat === 1 ? '#508dcc' : '#ed7341',
  )
  polygon(
    ctx,
    [
      [-12, -23],
      [10, -22],
      [9, -17],
      [-6, -15],
    ],
    seat === 1 ? '#85d5ff' : '#ff9451',
  )
  polygon(
    ctx,
    [
      [-14, -38],
      [-29, -62],
      [-24, -63],
      [-13, -53],
      [-8, -40],
    ],
    '#97e6d3',
    '#556b77',
  )
  polygon(
    ctx,
    [
      [1, -41],
      [6, -68],
      [12, -73],
      [11, -56],
      [7, -42],
    ],
    '#baffdf',
    '#627884',
  )
  const shell = ctx.createLinearGradient(-16, -50, 12, -19)
  shell.addColorStop(0, '#fff5d6')
  shell.addColorStop(0.6, '#e4d3af')
  shell.addColorStop(1, '#a38e82')
  oval(ctx, -1, -34, 20, 16, shell, -0.08)
  oval(ctx, 4, -34, 15, 11.8, '#635d65', -0.12)
  oval(ctx, 5, -35, 14.6, 11.2, '#222837', -0.12)
  ctx.fillStyle = '#a2fce7'
  ctx.fillRect(-1, -39, 4, 6)
  ctx.fillRect(10, -40, 4, 6)
  oval(ctx, -17, -31, 4.5, 5.8, '#937f6b')
  oval(ctx, -17, -32, 2.5, 3, '#dfba80')
  oval(ctx, 12, -16 - jumping * 4, 5.5, 4.1, '#f0c394', -0.7)
  ctx.restore()
}

export class DriftScene {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.facing = [1, 1]
    this.resize = new ResizeObserver(() => {
      this.layout = null
    })
    this.resize.observe(canvas)
  }

  measure(run) {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    this.canvas.width = Math.round(w * dpr)
    this.canvas.height = Math.round(h * dpr)
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const tiles = [...run.tiles.values()].sort((a, b) => a.x + a.y - b.x - b.y || a.x - b.x)
    const xs = tiles.map((t) => (t.x - t.y) / 2),
      ys = tiles.map((t) => (t.x + t.y) * 0.24)
    const left = Math.min(...xs) - 0.54,
      right = Math.max(...xs) + 0.54
    const top = Math.min(...ys) - 0.91,
      bottom = Math.max(...ys) + 0.63
    const maxSize = this.canvas.closest('.is-expanded') ? Infinity : 133
    const size = Math.min((w - 18) / (right - left), (h - 28) / (bottom - top), maxSize)
    this.layout = {
      board: run.tiles,
      size,
      tiles,
      cx: (w - size * (left + right)) / 2,
      cy: (h - size * (top + bottom)) / 2,
    }
  }

  project(x, y) {
    const { size, cx, cy } = this.layout
    return [cx + (x - y) * size * 0.5, cy + (x + y) * size * 0.24]
  }

  pick(x, y) {
    if (!this.layout) return
    const { size, cx, cy } = this.layout
    const across = (x - cx) / size,
      down = (y - cy) / (size * 0.48)
    return { x: Math.round(across + down), y: Math.round(down - across) }
  }

  draw(run, time) {
    if (!this.layout || this.layout.board !== run.tiles) this.measure(run)
    const { ctx, canvas } = this
    const { size, tiles } = this.layout
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight)
    const crew = run.couriers
      .map(({ tile, jump }, seat) => {
        const p = jump ? Math.min(1, jump.elapsed / HOP_TIME) : 0
        const x = tile.x + (jump ? (jump.to.x - tile.x) * p : 0)
        const y = tile.y + (jump ? (jump.to.y - tile.y) * p : 0)
        if (jump) this.facing[seat] = jump.to.x - jump.from.x > jump.to.y - jump.from.y ? 1 : -1
        return {
          seat,
          x,
          y,
          p,
          arc: Math.sin(p * Math.PI),
          fall: jump && !jump.to.kind ? p * p * 0.72 : 0,
        }
      })
      .sort((a, b) => a.x + a.y - b.x - b.y)
    const docking = run.lit === tiles.length
    // Small drifting specks carry motion into the painted horizon.
    for (let i = 0; i < 18; i++) {
      const px = (i * 137.7 + time * (2 + (i % 4))) % canvas.clientWidth
      const py =
        (i * 53.3 + Math.sin(time * 0.35 + i) * 7 + canvas.clientHeight) % canvas.clientHeight
      oval(ctx, px, py, 1.35, 0.85, '#fff4bf9e')
    }
    const drone = run.drone
    const drawCourier = ({ seat, x, y, p, arc, fall }) => {
      const [px, py] = this.project(x, y)
      ctx.save()
      ctx.translate(px + (crew.length === 2 ? (seat - 0.5) * size * 0.31 : 0), py)
      ctx.scale(size / 100, size / 100)
      oval(ctx, 0, 0, 16 - arc * 6, 5 - arc * 1.5, '#151b324f')
      ctx.translate(0, -arc * 41 + fall * 65)
      if (arc > 0) {
        for (let i = 0; i < 4; i++) {
          const offset = (p * 35 + i * 5) % 21
          oval(
            ctx,
            -this.facing[seat] * (8 + offset * 0.7),
            1 + offset * 0.4,
            2.2 - offset * 0.065,
            1.4,
            '#fff4bac0',
          )
        }
      }
      courier(ctx, time, arc, this.facing[seat], seat)
      if (crew.length === 2) {
        ctx.fillStyle = seat ? '#214c70' : '#774323'
        ctx.fillRect(-10, -85, 20, 12)
        ctx.fillStyle = '#fff4d7'
        ctx.font = 'bold 10px monospace'
        ctx.textAlign = 'center'
        ctx.fillText('P' + (seat + 1), 0, -76)
      }
      ctx.restore()
    }
    let drawn = 0
    for (const tile of tiles) {
      while (drawn < crew.length && tile.x + tile.y > Math.ceil(crew[drawn].x + crew[drawn].y)) {
        drawCourier(crew[drawn++])
      }
      const [tx, ty] = this.project(tile.x, tile.y)
      ctx.save()
      ctx.translate(tx, ty)
      ctx.scale(size / 100, size / 100)
      tileFace(ctx, tile, run.sector.glow, time, docking)
      if (drone && (drone.guarding === tile || drone.next === tile) && !run.stun) {
        ctx.strokeStyle = drone.guarding === tile ? '#ff775f' : '#edab76'
        ctx.lineWidth = 2
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        ctx.ellipse(0, 0, 25, 11, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
      }
      if (run.meteor?.tile === tile) this.drawMeteor(run.meteor, time)
      if (run.ripple) {
        const distance = Math.abs(tile.x - run.ripple.at.x) + Math.abs(tile.y - run.ripple.at.y)
        if (distance <= 1) {
          ctx.globalAlpha = run.ripple.time
          ctx.strokeStyle = '#ffffbd'
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.ellipse(
            0,
            -3,
            (1 - run.ripple.time) * 42,
            (1 - run.ripple.time) * 19,
            0,
            0,
            Math.PI * 2,
          )
          ctx.stroke()
        }
      }
      ctx.restore()
    }
    while (drawn < crew.length) drawCourier(crew[drawn++])
    if (drone) {
      const [dx, dy] = this.project(drone.x, drone.y)
      ctx.save()
      ctx.translate(dx, dy)
      ctx.scale(size / 100, size / 100)
      oval(ctx, 0, 0, 14, 5, '#25263f66')
      ctx.translate(0, -24 + Math.sin(time * 4) * 3)
      polygon(
        ctx,
        [
          [-25, -5],
          [-8, -10],
          [0, -6],
          [10, -10],
          [25, -5],
          [15, 1],
          [0, 7],
          [-15, 0],
        ],
        '#d69a63',
        '#473b4a',
      )
      oval(ctx, 0, -5, 11, 10, '#464357')
      oval(ctx, 1, -5, 7, 6, '#1f2136')
      oval(ctx, 1, -5, 4, 4, run.stun ? '#9ce2de' : '#ff7356')
      ctx.restore()
    }
    if (run.phase === 'cleared' || run.phase === 'won') {
      // Constellations burst around the dock as the station comes back online.
      const [ox, oy] = this.project(run.dock.x, run.dock.y)
      for (let i = 0; i < 44; i++) {
        const angle = i * 2.4,
          phase = (time * 0.65 + i * 0.019) % 1
        const radius = (0.2 + phase) * size * (1.2 + (i % 3) * 0.45)
        ctx.globalAlpha = 1 - phase
        oval(
          ctx,
          ox + Math.cos(angle) * radius,
          oy - size * 0.5 + Math.sin(angle) * radius * 0.65,
          2.8,
          1.8,
          i % 2 ? '#ffe19c' : run.sector.glow,
        )
      }
      ctx.globalAlpha = 1
    }
  }

  drawMeteor(storm, time) {
    const ctx = this.ctx
    ctx.strokeStyle = '#ff675e'
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.ellipse(0, -1, 25 + 4 * Math.sin(time * 20), 11, 0, 0, Math.PI * 2)
    ctx.stroke()
    if (storm.struck) {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          spread = 6 - storm.time * 55
        oval(
          ctx,
          Math.cos(a) * spread,
          Math.sin(a) * spread * 0.5 - 4 + storm.time * 18,
          3,
          2.5,
          '#ffa35c',
        )
      }
    } else {
      const height = Math.max(0, storm.time) * 95
      polygon(
        ctx,
        [
          [height * 0.3, -height - 3],
          [height * 0.3 + 14, -height - 29],
          [height * 0.3 + 5, -height],
        ],
        '#ff8559bb',
      )
      oval(ctx, height * 0.3, -height, 5, 5, '#ffdbc0')
    }
  }
}
