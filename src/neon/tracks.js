export const COLORS = ['#42ebe3', '#ff59ad', '#bafa57', '#ff9948']
export const COLOR_NAMES = ['Cyan', 'Magenta', 'Lime', 'Orange']
export const LANE_WIDTH = 2.7
export const HEIGHT = { small: 2.3, medium: 4.2, mega: 7.8 }
const all = [0, 1, 2, 3]
const segment = (x, length, type, lanes = all) => ({ x, length, type, lanes })

// Each knot is [metres from the start, surface height]. The straights between
// knots are the actual riding surfaces, including the backs of the mounds.
const tabletop = [
  [0, 0],
  [3, 0.45],
  [8, 2.2],
  [23, 2.2],
  [32, 0.45],
  [36, 0],
]
const double = [
  [0, 0],
  [3, 0.7],
  [8, 3],
  [14, 0],
  [20, 0],
  [26, 2.4],
  [29, 4.1],
  [37, 0.1],
  [39, 0],
]
const stepDown = [
  [0, 0],
  [4, 0.8],
  [11, 4.3],
  [16, 4.3],
  [21, 2.5],
  [30, 2.5],
  [34, 4.15],
  [44, 0.15],
  [46, 0],
]
const rhythm = [
  [0, 0],
  [3, 0.5],
  [8, 2.5],
  [15, 0],
  [20, 0.9],
  [25, 3.35],
  [34, 0.55],
  [36, 0.4],
  [39, 1.25],
  [44, 3.25],
  [50, 0.5],
  [54, 0.5],
  [62, 4],
  [71, 0.65],
  [74, 0],
]
const splitDistance = [
  [0, 0],
  [3, 0.85],
  [8, 3],
  [16, 0],
  [20, 0.4],
  [25, 3.65],
  [36, 0.45],
  [38, 0.25],
  [41, 2],
  [46, 4.45],
  [58, 0.4],
  [60, 0],
]
const highStep = [
  [0, 0],
  [4, 1.2],
  [14, 7.2],
  [21, 4.4],
  [29, 3.5],
  [35, 4.3],
  [43, 6.5],
  [54, 0.45],
  [56, 0],
]
function feature(x, type, knots, lanes = all) {
  return { ...segment(x, knots.at(-1)[0], type, lanes), knots }
}

export const TRACKS = [
  {
    name: 'Sunset Circuit',
    theme: 'sunset',
    difficulty: 'Easy',
    length: 480,
    segments: [
      feature(34, 'small', tabletop),
      segment(75, 14, 'mud', [0, 1]),
      segment(91, 6, 'cool', [1]),
      feature(119, 'medium', double, [1, 2, 3]),
      segment(164, 24, 'whoops', [0, 1]),
      segment(202, 12, 'oil', [2, 3]),
      segment(230, 6, 'cool', [2, 3]),
      feature(269, 'small', tabletop),
      feature(320, 'mega', stepDown, [0, 1]),
      segment(369, 18, 'mud', [1, 2]),
      segment(394, 6, 'cool', [1]),
      feature(432, 'medium', double),
    ],
  },
  {
    name: 'Ion Causeway',
    theme: 'harbor',
    difficulty: 'Medium',
    length: 570,
    segments: [
      feature(24, 'small', tabletop),
      segment(62, 15, 'oil', [0, 2]),
      feature(80, 'medium', double, [1, 3]),
      segment(121, 36, 'whoops'),
      segment(171, 6, 'cool', [0]),
      feature(195, 'mega', stepDown, [0, 1, 2]),
      segment(248, 17, 'mud', [1, 3]),
      feature(267, 'medium', rhythm),
      segment(343, 13, 'oil', [0, 1]),
      segment(363, 6, 'cool', [1]),
      segment(391, 30, 'whoops', [1, 2, 3]),
      feature(425, 'mega', splitDistance, [0, 1, 2]),
      segment(492, 6, 'cool', [3]),
      feature(520, 'medium', double, [2, 3]),
    ],
  },
  {
    name: 'Voltage Divide',
    theme: 'canyon',
    difficulty: 'Hard',
    length: 670,
    segments: [
      feature(17, 'medium', double),
      segment(58, 18, 'mud', [0, 2, 3]),
      feature(89, 'mega', stepDown, [0, 2]),
      segment(139, 30, 'whoops'),
      segment(180, 14, 'oil', [1, 2, 3]),
      segment(201, 6, 'cool', [2]),
      feature(222, 'mega', rhythm),
      segment(303, 13, 'mud', [0, 1]),
      segment(329, 36, 'whoops', [0, 2, 3]),
      feature(382, 'mega', splitDistance),
      segment(455, 18, 'oil'),
      segment(483, 6, 'cool', [1]),
      feature(509, 'medium', rhythm, [1, 2, 3]),
      segment(548, 30, 'whoops', [0]),
      feature(590, 'mega', highStep),
      segment(647, 6, 'cool', [0, 3]),
    ],
  },
  {
    name: 'Glacier Pass',
    theme: 'glacier',
    difficulty: 'Medium',
    length: 620,
    segments: [
      feature(27, 'small', tabletop),
      segment(75, 24, 'whoops', [1, 2]),
      feature(108, 'medium', double, [0, 1, 2]),
      segment(160, 18, 'oil', [0, 3]),
      segment(188, 8, 'cool', [0, 3]),
      feature(217, 'mega', stepDown),
      segment(284, 24, 'whoops', [0, 2]),
      feature(321, 'mega', splitDistance, [1, 2, 3]),
      segment(403, 16, 'mud', [1, 2]),
      segment(429, 8, 'cool', [1, 2]),
      feature(461, 'medium', rhythm),
      feature(558, 'small', tabletop, [0, 3]),
    ],
  },
  {
    name: 'Foundry Run',
    theme: 'foundry',
    difficulty: 'Hard',
    length: 710,
    segments: [
      feature(26, 'medium', double),
      segment(79, 18, 'oil', [0, 1, 3]),
      feature(111, 'medium', rhythm, [0, 1, 2]),
      segment(134, 24, 'whoops', [3]),
      segment(202, 9, 'cool', [1, 3]),
      feature(235, 'mega', highStep),
      segment(305, 30, 'whoops', [0, 2, 3]),
      segment(352, 22, 'mud', [1, 3]),
      feature(399, 'mega', splitDistance),
      segment(477, 8, 'cool', [0, 2]),
      feature(514, 'mega', stepDown, [1, 2]),
      feature(598, 'medium', rhythm),
    ],
  },
]
export function profile(seg, dx) {
  if (seg.knots) {
    let i = 1
    while (i < seg.knots.length - 1 && dx >= seg.knots[i][0]) i++
    const [x0, h0] = seg.knots[i - 1],
      [x1, h1] = seg.knots[i]
    const slope = (h1 - h0) / (x1 - x0)
    return { height: h0 + (dx - x0) * slope, slope, faceStart: x0 }
  }
  if (HEIGHT[seg.type])
    return { height: (HEIGHT[seg.type] * dx) / seg.length, slope: HEIGHT[seg.type] / seg.length }
  if (seg.type === 'whoops') {
    const angle = (dx * Math.PI) / 3
    return { height: 0.42 * (1 - Math.cos(angle)), slope: ((0.42 * Math.PI) / 3) * Math.sin(angle) }
  }
  return { height: 0, slope: 0 }
}
export function terrain(track, x, lane) {
  const local = x % track.length
  const seg = track.segments.find(
    (s) => local >= s.x && local < s.x + s.length && s.lanes.includes(Math.round(lane)),
  )
  return { seg, ...(seg ? profile(seg, local - seg.x) : { height: 0, slope: 0 }) }
}

export function surfaceOffsets(seg) {
  if (seg.knots) return seg.knots.map(([x]) => x)
  if (seg.type === 'whoops') return Array.from({ length: seg.length * 2 + 1 }, (_, i) => i / 2)
  return [0, seg.length]
}

export const GENERATED = TRACKS.length
export const SEED_LIMIT = 24

export function generateTrack(seed, round) {
  let state = 2166136261
  for (const character of seed + ':' + round) {
    state = Math.imul(state ^ character.codePointAt(0), 16777619)
  }
  const pick = (count) => {
    state = (state + 0x6d2b79f5) | 0
    let mix = Math.imul(state ^ (state >>> 15), state | 1)
    mix ^= mix + Math.imul(mix ^ (mix >>> 7), mix | 61)
    return ((((mix ^ (mix >>> 14)) >>> 0) / 4294967296) * count) | 0
  }
  const themes = TRACKS.map((track) => track.theme)
  const theme = themes[pick(themes.length)]
  const shapes = [
    ['small', tabletop],
    ['medium', double],
    ['mega', stepDown],
    ['medium', rhythm],
    ['mega', splitDistance],
    ['mega', highStep],
  ]
  const segments = [feature(26 + pick(10), 'small', tabletop)]
  let end = segments[0].x + segments[0].length
  const count = 7 + pick(4)
  for (let i = 0; i < count; i++) {
    const x = end + 10 + pick(15)
    const lane = pick(4)
    const lanes = [lane, (lane + 1) % 4]
    let next
    if (i % 3 === 1) {
      next = segment(x, 12 + pick(7), pick(2) ? 'mud' : 'oil', lanes)
      segments.push(next, segment(x + next.length + 6, 8, 'cool', lanes))
      end = x + next.length + 14
    } else {
      if (i % 3 === 0) {
        const [type, knots] = shapes[1 + pick(shapes.length - 1)]
        next = feature(x, type, knots, pick(3) ? lanes : all)
      } else {
        next = pick(2)
          ? segment(x, 18 + 6 * pick(3), 'whoops', lanes)
          : feature(x, 'small', tabletop, lanes)
      }
      segments.push(next)
      end = x + next.length
    }
  }
  return { name: 'Seeded Run ' + round, theme, length: end + 45, segments }
}
