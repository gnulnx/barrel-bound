// Survey rows are [yards from tee, centre, half width, altitude].
// Each hole uses the same survey for the flyby, lie map and shot physics.
export const surveys = new Map()
function register(plan) {
  const { layout, name, par, pin, rows, sand, trees, ponds = [] } = plan
  const point = ([x, n]) => ({ x, z: -n })
  const area = ([x, n, rx, rz]) => ({ ...point([x, n]), rx, rz })
  plan.hole = {
    layout,
    name,
    par,
    tee: point([0, 0]),
    pin: point(pin),
    fairway: rows.slice(1, -1).map(([n, x]) => point([x, n])),
    bunkers: sand.map(area),
    trees: trees.map(point),
    water: ponds.map(area),
    terrain: [],
  }
  const [px, end, rx, rz, tilt] = pin
  plan.at = (n) => {
    let i = 1
    while (rows[i][0] < n && i < rows.length - 1) i++
    const [a, x, w, y] = rows[i - 1],
      [b, X, W, Y] = rows[i]
    const t = Math.max(0, Math.min(1, (n - a) / (b - a))),
      s = t * t * (3 - 2 * t)
    return { x: x + (X - x) * s, w: w + (W - w) * s, y: y + (Y - y) * s }
  }
  plan.greenRadius = (x, z) => {
    const v = z + end
    return Math.hypot((x - px + v * tilt) / (rx + 1.5 * Math.sin(v * 0.26)), v / rz)
  }
  plan.apronRadius = (x, z) => {
    const n = -z,
      { x: cx, w } = plan.at(n)
    return Math.hypot((x - cx) / (w + 1.3 * Math.sin(n * 0.11)), Math.max(0, plan.start - n, n - end) / 18)
  }
  surveys.set(layout, plan)
}
export const survey = (h) => surveys.get(h.layout)
export const hump = (x, z) => Math.exp(-x * x - z * z)

register({
  teeAim: 8,
  layout: 'quarry',
  name: 'Quarry Road',
  par: 4,
  pin: [-42, 388, 16, 19, -0.29],
  start: 81,
  rows: [
    [0, 0, 16, 24],
    [58, 6, 17, 11],
    [146, 23, 18, 19],
    [224, 34, 28, 31],
    [271, 12, 20, 33],
    [328, -32, 17, 28],
    [388, -42, 23, 34],
  ],
  sand: [
    [1, 176, 8, 16],
    [53, 213, 9, 15],
    [-4, 254, 8, 13],
    [-61, 370, 7, 13],
    [-26, 394, 6, 13],
  ],
  trees: [
    [-16, 105],
    [49, 145],
    [-9, 197],
    [64, 234],
    [-31, 262],
    [-45, 282],
    [10, 338],
    [-70, 379],
    [-46, 417],
    [-34, 420],
  ],
  bank: (x, n) =>
    (17 + 3 * Math.cos(n * 0.14)) *
    hump(0, (n - 117) / 90) *
    Math.min(1, Math.max(0, (Math.abs(x - n * 0.16) - 23) / 4)),
  flight: [
    [0, 5, -12, 5, 56],
    [4, 30, 38, 19, 149],
    [4, 62, 119, 32, 224],
    [48, 58, 205, 0, 289],
    [9, 46, 280, -35, 358],
    [-21, 28, 347, -42, 388],
  ],
})

register({
  layout: 'bog',
  name: 'Cranberry Bog',
  par: 5,
  pin: [21, 510, 18, 14, 0.38],
  start: 85,
  teeAim: -6,
  rows: [
    [0, 0, 15, 21],
    [104, -9, 17, 5],
    [201, -33, 30, 6],
    [242, -29, 26, 5],
    [313, -2, 12, 4],
    [386, 15, 12, 4],
    [449, 29, 23, 7],
    [510, 21, 21, 10],
  ],
  sand: [
    [-56, 211, 9, 17],
    [-5, 234, 7, 15],
    [47, 437, 10, 14],
    [5, 495, 9, 10],
    [38, 520, 8, 10],
  ],
  trees: [
    [-73, 162],
    [-59, 244],
    [76, 480],
    [46, 534],
    [8, 544],
    [-13, 511],
  ],
  ponds: [
    [-47, 109, 34, 66],
    [41, 113, 34, 69],
    [-51, 351, 47, 80],
    [55, 319, 42, 75],
    [-26, 419, 36, 54],
    [79, 409, 43, 54],
  ],
  clear: (x, n) => Math.abs(x) < 116 && n < 478,
  flowers: [
    [-11, -18, 5],
    [11, -21, 5],
    [46, -483, 7],
  ],
  flight: [
    [0, 5, -12, -8, 55],
    [3, 42, 42, -24, 170],
    [-29, 75, 125, -28, 248],
    [-69, 78, 217, -4, 332],
    [-32, 64, 301, 18, 409],
    [24, 52, 393, 28, 477],
    [45, 28, 474, 21, 510],
  ],
})

register({
  layout: 'kettle',
  name: 'The Kettle',
  par: 3,
  pin: [-10, 175, 15, 17, -0.23],
  start: 132,
  rows: [
    [0, 0, 12, 48],
    [41, 3, 14, 23],
    [95, 7, 18, 14],
    [139, 4, 22, 10],
    [175, -10, 21, 11],
  ],
  sand: [
    [-26, 163, 7, 12],
    [-4, 152, 8, 5],
    [7, 183, 6, 11],
  ],
  trees: [
    [-17, 36],
    [22, 42],
    [-28, 83],
    [34, 125],
    [-41, 182],
    [-23, 204],
    [-10, 206],
    [1, 208],
    [14, 201],
  ],
  bank: (x, n) => 23 * Math.min(1, ((x + 5) / 64) ** 2) + 22 * hump(0, (n - 226) / 24),
  flowers: [
    [-8, -9, 3],
    [11, -19, 4],
    [-32, -146, 5],
    [16, -165, 5],
  ],
  flight: [
    [0, 5, -12, 0, 74],
    [-6, 35, 23, 3, 120],
    [18, 58, 65, 3, 146],
    [29, 44, 119, -7, 168],
    [4, 12, 142, -10, 175],
  ],
})

register({
  layout: 'hayfield',
  name: 'Hayfield Rise',
  par: 4,
  pin: [38, 408, 17, 16, 0.36],
  teeAim: -3,
  start: 87,
  rows: [
    [0, 0, 14, 27],
    [68, -19, 18, 20],
    [147, -26, 26, 32],
    [196, -15, 23, 43],
    [268, 6, 31, 14],
    [310, 26, 22, 13],
    [367, 49, 19, 17],
    [408, 38, 22, 21],
  ],
  sand: [
    [-46, 161, 10, 13],
    [25, 238, 8, 17],
    [-14, 289, 10, 14],
    [22, 390, 9, 12],
    [56, 412, 7, 15],
  ],
  trees: [
    [-66, 189],
    [45, 216],
    [-41, 306],
    [70, 359],
    [20, 438],
    [41, 443],
  ],
  clear: (x, n) => Math.abs(x) < 107 && n < 376,
  bank: (x, n) => 2.4 * hump(0, (n - 185 - 0.14 * x) / 1.4) + 1 * hump((x - 55) / 32, (n - 135) / 70),
  flowers: [
    [-12, -15, 5],
    [13, -12, 4],
    [-36, -231, 6],
    [70, -385, 5],
  ],
  flight: [
    [0, 5, -12, -11, 73],
    [-5, 35, 44, -21, 163],
    [-45, 49, 127, -12, 208],
    [-34, 56, 186, 6, 267],
    [19, 79, 238, 35, 327],
    [65, 43, 324, 46, 385],
    [62, 25, 370, 38, 408],
  ],
})
