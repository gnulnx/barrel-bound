// A screen-printed race poster drawn directly into a resolution-independent canvas.
function poster(canvas) {
  const c = canvas.getContext('2d')
  const card = canvas.hasAttribute('data-card')
  const W = card ? 680 : 1280,
    H = card ? 390 : 372
  canvas.width = W * 1.5
  canvas.height = H * 1.5
  c.scale(1.5, 1.5)
  let seed = 93
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const grad = (y, h, a, b) => {
    const g = c.createLinearGradient(0, y, 0, h)
    g.addColorStop(0, a)
    g.addColorStop(1, b)
    return g
  }
  const rect = (x, y, w, h, col) => {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  function poly(col, points, stroke) {
    c.beginPath()
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
    c.closePath()
    c.fillStyle = col
    c.fill()
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = 2
      c.stroke()
    }
  }
  function line(x, y, u, v, col, width) {
    c.beginPath()
    c.strokeStyle = col
    c.lineWidth = width
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  function circle(x, y, r, col) {
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fillStyle = col
    c.fill()
  }
  const dark = '#171a2a',
    bright = '#ffca62',
    green = '#b9ff6a'
  rect(0, 0, W, H, grad(0, H, '#492943', '#ff9064'))
  const sunX = W * (card ? 0.55 : 0.75)
  circle(sunX, 154, 141, grad(14, 294, '#fff3ae', '#ff9550'))
  c.save()
  c.beginPath()
  c.arc(sunX, 154, 141, 0, Math.PI * 2)
  c.clip()
  for (let i = 0; i < 12; i++) rect(sunX - 142, 147 + i * 13, 284, 2 + i / 3, '#d07060')
  c.restore()
  for (let i = 0; i < 70; i++) {
    const x = random() * W,
      y = random() * 165
    line(x, y, x + random() * 48 + 1, y, '#ffb99655', 1)
  }
  for (let layer = 0; layer < 2; layer++) {
    const floor = 260 + layer * 41
    for (let x = -10; x < W; ) {
      const w = 9 + random() * 35,
        h = 14 + random() * (layer ? 76 : 102),
        y = floor - h
      rect(x, y, w, h, layer ? '#552f47' : '#9f5462')
      rect(x + 4, y - 4, w - 8, 4, layer ? '#63364e' : '#a25a64')
      if (random() > 0.68) line(x + w / 2, y, x + w / 2, y - 12 - random() * 18, '#81455a', 1.6)
      for (let row = y + 7; row < floor; row += 7)
        if (random() > 0.35) rect(x + 2, row, w * 0.44, 1.4, '#ffc28378')
      x += w + random() * 4
    }
  }
  poly('#673047', [
    [0, 254],
    [W * 0.15, 224],
    [W * 0.38, 294],
    [W * 0.6, 244],
    [W * 0.78, 314],
    [W, 235],
    [W, H],
    [0, H],
  ])
  poly('#342238', [
    [0, 295],
    [W * 0.23, 251],
    [W * 0.38, 331],
    [W * 0.58, 282],
    [W * 0.74, 336],
    [W, 253],
    [W, H],
    [0, H],
  ])
  for (let i = 0; i < 80; i++) {
    const x = random() * W,
      y = 300 + random() * 74
    line(x, y, x + random() * 64, y - 8, '#cc666547', 1.8)
  }
  // Cantilevered takeoff ramp and its exposed truss.
  const lip = W * 0.67
  poly('#211d2e', [
    [lip - 460, H + 10],
    [lip, 247],
    [lip, 263],
    [lip - 435, H + 18],
  ])
  line(lip - 470, H + 12, lip, 247, '#ffbc70', 3)
  for (let i = 0; i < 8; i++) {
    const x = lip - i * 49,
      y = 257 + i * 13.3
    line(x, y, x, H, '#322339', 7)
    line(x, y, x - 49, y + 70, '#322339', 4)
  }
  const bx = W * (card ? 0.54 : 0.755),
    by = card ? 199 : 188
  c.save()
  c.translate(bx, by)
  c.rotate(-0.22)
  c.scale(card ? 1.12 : 1.22, card ? 1.12 : 1.22)
  for (let i = 0; i < 22; i++) {
    const x = -112 - random() * 145,
      y = 10 + random() * 72
    line(x, y, x - 10 - random() * 50, y, '#ffa359ad', 1 + random() * 1.6)
  }
  function wheel(x, y, r) {
    circle(x, y, r + 1, '#ef9261')
    for (let i = 0; i < 34; i++) {
      c.save()
      c.translate(x, y)
      c.rotate((i * Math.PI) / 17)
      rect(r - 2, -3, 6, 6, dark)
      c.restore()
    }
    circle(x, y, r, dark)
    circle(x, y, r - 7, '#657983')
    circle(x, y, r - 9, '#aff3ca')
    circle(x, y, r - 11, '#513c4c')
    for (let i = 0; i < 17; i++) {
      const a = (i * Math.PI * 2) / 17
      line(
        x + Math.cos(a + 0.7) * 6,
        y + Math.sin(a + 0.7) * 6,
        x + Math.cos(a) * (r - 12),
        y + Math.sin(a) * (r - 12),
        '#e4b99d',
        1.15,
      )
    }
    circle(x, y, 9, '#242633')
    circle(x, y, 5, '#c0d6bf')
  }
  wheel(-68, 37, 34)
  wheel(75, 37, 35)
  const bar = (x, y, u, v, col, w) => {
    line(x, y, u, v, dark, w + 4)
    line(x, y, u, v, col, w)
  }
  bar(-68, 37, -11, 18, '#96a698', 6)
  bar(-65, 35, -17, -17, '#52636b', 5)
  bar(-27, -17, 0, 25, '#d7eaa7', 5)
  bar(1, 25, 36, -23, '#a9baab', 5)
  bar(41, -35, 74, 36, '#e2c489', 8)
  bar(57, 0, 74, 35, '#bcc9ca', 5)
  poly(dark, [
    [-104, -20],
    [-68, -19],
    [-26, -12],
    [0, 3],
    [-49, -2],
    [-90, -9],
  ])
  poly(green, [
    [-104, -22],
    [-60, -21],
    [-25, -10],
    [-54, -8],
    [-83, -13],
  ])
  poly(
    '#343540',
    [
      [-37, -13],
      [9, -17],
      [22, -2],
      [7, 21],
      [-15, 21],
      [-28, 8],
    ],
    dark,
  )
  for (let i = 0; i < 5; i++) line(-17, -5 + i * 4, 5, -8 + i * 4, '#8b9189', 1.8)
  poly(
    green,
    [
      [-70, -17],
      [-31, -20],
      [-8, -26],
      [32, -28],
      [16, -7],
      [-20, 0],
      [-47, -4],
    ],
    dark,
  )
  poly('#ffffc8', [
    [-42, -13],
    [-15, -16],
    [-23, -3],
    [-47, -4],
  ])
  c.font = 'italic bold 13px monospace'
  c.fillStyle = dark
  c.fillText('04', -43, -3)
  poly('#22303a', [
    [-67, -22],
    [-37, -25],
    [-12, -26],
    [1, -23],
    [-23, -16],
    [-52, -17],
  ])
  poly(
    green,
    [
      [35, -26],
      [48, -30],
      [82, -24],
      [96, -18],
      [58, -20],
      [45, -15],
    ],
    dark,
  )
  poly(
    '#e9ffbc',
    [
      [28, -41],
      [44, -42],
      [49, -25],
      [36, -21],
    ],
    dark,
  )
  bar(37, -35, 28, -48, '#cbd4b9', 3)
  bar(28, -48, 14, -47, '#9eaeb1', 3)
  // Articulated rider, jersey panels, knee guards, gloves and helmet visor.
  poly(
    '#293142',
    [
      [-30, -50],
      [-8, -49],
      [7, -29],
      [-8, -12],
      [-19, 6],
      [-31, 4],
      [-22, -23],
      [-37, -31],
    ],
    dark,
  )
  poly('#586371', [
    [-19, -32],
    [0, -32],
    [-12, -17],
    [-21, -16],
  ])
  poly(
    '#e3e5c0',
    [
      [-27, -13],
      [-16, -12],
      [-21, 2],
      [-9, 5],
      [-9, 10],
      [-33, 9],
    ],
    dark,
  )
  poly(
    '#252e3b',
    [
      [-39, -42],
      [-28, -70],
      [-4, -87],
      [13, -77],
      [5, -59],
      [-14, -41],
      [-22, -34],
    ],
    dark,
  )
  poly('#a5f593', [
    [-29, -68],
    [-6, -84],
    [6, -78],
    [-6, -73],
    [-24, -52],
    [-35, -49],
  ])
  poly('#697786', [
    [-26, -49],
    [-8, -67],
    [-3, -64],
    [-19, -44],
  ])
  bar(4, -73, 8, -53, '#66737b', 10)
  bar(8, -53, 27, -47, '#b3c3ae', 7)
  circle(28, -47, 5, dark)
  poly(
    '#28303f',
    [
      [-10, -87],
      [-8, -101],
      [4, -109],
      [18, -107],
      [25, -98],
      [22, -89],
      [25, -82],
      [15, -77],
      [3, -80],
    ],
    dark,
  )
  poly(green, [
    [-9, -96],
    [-5, -104],
    [5, -109],
    [17, -106],
    [25, -98],
    [35, -97],
    [27, -93],
    [10, -97],
  ])
  poly('#92fae0', [
    [10, -94],
    [25, -91],
    [21, -86],
    [10, -88],
  ])
  poly('#d4e0bd', [
    [7, -85],
    [15, -82],
    [24, -85],
    [22, -80],
    [14, -78],
  ])
  c.restore()
  for (let i = 0; i < 9500; i++) {
    const k = random()
    rect(random() * W, random() * H, 1.2, 1.2, k > 0.5 ? '#fff6bc1a' : '#140d2017')
  }
  if (!card) {
    const fade = c.createLinearGradient(0, 0, W * 0.63, 0)
    fade.addColorStop(0, '#1a1926ee')
    fade.addColorStop(0.62, '#261d2ac9')
    fade.addColorStop(1, '#241a2600')
    rect(0, 0, W, H, fade)
  }
}
document.querySelectorAll('canvas[data-poster]').forEach(poster)
