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
