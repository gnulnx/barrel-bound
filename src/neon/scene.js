import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { HEIGHT, LANE_WIDTH, profile, surfaceOffsets, terrain } from './tracks.js'

import { ENVIRONMENTS } from './environments.js'

const rock = new T.DodecahedronGeometry(1)
const peak = new T.ConeGeometry(1, 2, 5)

const laneZ = (lane) => (lane - 1.5) * LANE_WIDTH
const mat = (color, glow = false) =>
  glow
    ? new T.MeshBasicMaterial({ color })
    : new T.MeshStandardMaterial({ color, roughness: 0.64, metalness: 0.24, flatShading: true })
const box = new T.BoxGeometry()
const cylinder = new T.CylinderGeometry(1, 1, 1, 10)
const ball = new T.IcosahedronGeometry(1, 1)
function mesh(group, geo, material, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new T.Mesh(geo, material)
  group.add(m)
  m.position.set(x, y, z)
  m.scale.set(sx, sy, sz)
  return m
}
function rod(group, a, b, radius, material) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const d = end.clone().sub(start)
  const m = mesh(
    group,
    cylinder,
    material,
    ...start.clone().lerp(end, 0.5).toArray(),
    radius,
    d.length(),
    radius,
  )
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
  return m
}
function bike(color) {
  const root = new T.Group(),
    chassis = new T.Group(),
    rider = new T.Group()
  const black = mat(0x191827),
    silver = mat(0xc8d7db),
    paint = mat(color),
    neon = mat(color, true)
  root.add(chassis, rider)
  const wheels = []
  for (const x of [-0.98, 1.02]) {
    const w = new T.Group()
    w.position.set(x, 0.48, 0)
    chassis.add(w)
    wheels.push(w)
    mesh(w, new T.TorusGeometry(0.39, 0.115, 7, 20), black, 0, 0, 0)
    mesh(w, new T.TorusGeometry(0.32, 0.03, 6, 20), neon, 0, 0, 0.075)
    for (let i = 0; i < 5; i++)
      mesh(w, box, silver, 0, 0, 0.02, 0.023, 0.64, 0.035).rotation.z = (i * Math.PI) / 5
    mesh(w, cylinder, silver, 0, 0, 0, 0.11, 0.3, 0.11).rotation.x = Math.PI / 2
  }
  for (const z of [-0.13, 0.13]) {
    rod(chassis, [-0.99, 0.48, z], [-0.1, 0.58, z], 0.055, silver)
    rod(chassis, [-0.65, 0.98, z], [-0.1, 0.55, z], 0.055, paint)
    rod(chassis, [-0.1, 0.55, z], [0.52, 1.14, z], 0.06, paint)
    rod(chassis, [1.02, 0.48, z], [0.53, 1.47, z], 0.055, silver)
    rod(chassis, [0.53, 1.45, z], [0.35, 1.57, z], 0.035, black)
  }
  mesh(chassis, ball, black, 0, 0.78, 0, 0.41, 0.27, 0.23)
  for (let i = 0; i < 4; i++)
    mesh(chassis, box, silver, 0.05, 0.72 + i * 0.07, 0, 0.38, 0.027, 0.44)
  mesh(chassis, ball, paint, -0.06, 1.04, 0, 0.66, 0.25, 0.27).rotation.z = 0.13
  mesh(chassis, box, black, -0.36, 1.23, 0, 0.8, 0.085, 0.35).rotation.z = 0.08
  mesh(chassis, box, paint, -0.88, 1.16, 0, 0.78, 0.09, 0.36).rotation.z = -0.15
  mesh(chassis, box, paint, 0.91, 1.07, 0, 0.76, 0.08, 0.32).rotation.z = -0.09
  mesh(chassis, box, paint, 0.56, 1.28, 0, 0.19, 0.37, 0.39).rotation.z = 0.3
  mesh(chassis, box, mat(0xfcffcf, true), 0.68, 1.32, 0, 0.04, 0.13, 0.32)
  const beam = mesh(
    chassis,
    new T.ConeGeometry(0.36, 2, 12, 1, true),
    new T.MeshBasicMaterial({
      color: 0xfff0a1,
      transparent: true,
      opacity: 0.075,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    1.69,
    1.24,
    0,
  )
  beam.rotation.z = Math.PI / 2 - 0.06
  mesh(rider, ball, paint, -0.23, 1.58, 0, 0.24, 0.41, 0.24).rotation.z = -0.48
  mesh(rider, ball, black, 0.02, 2.05, 0, 0.26, 0.28, 0.24)
  mesh(rider, box, neon, 0.15, 2.09, 0, 0.29, 0.085, 0.43)
  mesh(rider, box, paint, 0.13, 2.27, 0, 0.42, 0.055, 0.42)
  for (const z of [-0.21, 0.21]) {
    rod(rider, [-0.36, 1.33, z], [0.02, 1.12, z], 0.12, black)
    rod(rider, [0.02, 1.12, z], [-0.23, 0.76, z], 0.09, silver)
    mesh(rider, box, black, -0.18, 0.74, z, 0.3, 0.12, 0.19)
    rod(rider, [-0.12, 1.82, z], [0, 1.54, z], 0.086, paint)
    rod(rider, [0, 1.54, z], [0.35, 1.56, z], 0.068, silver)
  }
  return { root, chassis, rider, wheels, neon, paint, seq: -1 }
}
// Bake the stationary stadium into spatial chunks to keep draw calls low.
function stadium(track, rampSections) {
  const root = new T.Group(),
    batches = new Map()
  let rampLane = -1
  const transform = new T.Object3D()
  function add(geometry, color, x, y, z, sx, sy, sz, angle = 0, lit = false) {
    transform.position.set(x, y, z)
    transform.scale.set(sx, sy, sz)
    transform.rotation.set(0, 0, angle)
    transform.updateMatrix()
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    g.applyMatrix4(transform.matrix)
    g.deleteAttribute('uv')
    const n = g.attributes.position.count,
      rgb = new Float32Array(n * 3),
      col = new T.Color(color)
    for (let i = 0; i < n; i++) col.toArray(rgb, i * 3)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    const surface = lit ? 'glow' : color === '#181925' || color === '#51373c' ? 'slick' : 'solid'
    const key = [Math.floor(x / 70), surface, rampLane].join(':')
    if (!batches.has(key)) batches.set(key, [])
    batches.get(key).push(g)
  }
  const bar = (...args) => add(box, ...args)
  const length = track.length * 2
  const theme = ENVIRONMENTS[track.theme]
  let seed = 123
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (let x = -70; x < length + 80; x += 14) {
    bar(theme.ground, x, -0.73, -31, 14, 1, 110)
    bar('#47384d', x, -0.15, -7.1, 14, 0.22, 3.25)
    bar('#262636', x, -0.1, 6.3, 14, 0.16, 1.55)
    for (let j = 0; j < 7; j++) {
      bar(j % 2 ? '#776075' : '#353745', x - 6 + j * 2, 0.02, 5.72, 1.86, 0.08, 0.48)
      bar('#484050', x - 6 + j * 2, 0.1, -7.15, 0.26, 0.14, 1.8)
    }
    bar(theme.road, x, -0.27, 0, 14, 0.5, 11)
    for (let i = 0; i < 5; i++)
      bar(
        i % 4 === 0 ? theme.rail : '#82c8ca',
        x,
        0.008,
        (i - 2) * LANE_WIDTH,
        i % 4 === 0 ? 14 : 7,
        0.025,
        0.06,
        0,
        true,
      )
    for (let i = 0; i < 18; i++)
      bar(
        '#736271',
        x + (rand() - 0.5) * 14,
        0.014,
        (rand() - 0.5) * 10,
        0.1 + rand() * 0.7,
        0.01,
        0.035,
      )
    if (track.theme === 'sunset') {
      // Grandstand tiers, illuminated roofline and individual LED crowd panels.
      for (let j = 0; j < 4; j++) {
        bar('#362c46', x, j * 0.79, -10 - j * 1.45, 14, 0.85, 1.8)
        bar('#ad5879', x, j * 0.79 + 0.45, -9.3 - j * 1.45, 14, 0.065, 0.07, 0, true)
        for (let i = 0; i < 10; i++)
          bar(
            rand() > 0.45 ? '#ef9c86' : '#81c7d4',
            x + (rand() - 0.5) * 14,
            j * 0.79 + 0.75,
            -10 - j * 1.45,
            0.16,
            0.26,
            0.12,
            0,
            true,
          )
      }
      bar('#26243b', x, 3.4, -15.5, 14, 0.4, 0.6)
      bar('#ed789a', x, 3.65, -15.5, 14, 0.06, 0.62, 0, true)
      const h = 4 + rand() * 16,
        w = 4 + rand() * 7,
        z = -44 - rand() * 13
      bar('#44364f', x, h / 2, z, w, h, 5)
      bar('#43384f', x + w * 0.17, h + 0.65, z, w * 0.51, 1.3, 3)
      if (h > 14) bar('#96728a', x + w * 0.2, h + 2.3, z, 0.09, 3.6, 0.09)
      bar('#ac607a', x, h + 0.05, z, w, 0.1, 5.1, 0, true)
      for (let j = 1; j < h; j += 1.25)
        bar('#ffb086', x + 0.6, j, z + 2.52, w * 0.51, 0.11, 0.04, 0, true)
    } else if (track.theme === 'harbor') {
      // Container quays, reflections and cranes break up the waterfront.
      bar('#24566b', x, -0.18, -24, 14, 0.1, 29)
      bar('#54aac2', x + rand() * 7, -0.09, -19 - rand() * 14, 8, 0.03, 0.14, 0, true)
      const stack = 1 + Math.round(rand() * 2)
      for (let row = 0; row < stack; row++) {
        bar(row % 2 ? '#9b6145' : '#345c76', x, 0.8 + row * 1.7, -33, 12, 1.6, 3)
        for (let f = -5; f <= 5; f++)
          bar('#7098a0', x + f, 0.8 + row * 1.7, -31.48, 0.045, 1.5, 0.05)
      }
      if (Math.round(x / 14) % 4 === 0) {
        bar('#617888', x, 7, -29, 1, 14, 1)
        bar('#9ca7a5', x + 4, 14, -29, 17, 0.65, 1)
        bar('#d99c64', x + 10, 11.4, -29, 0.06, 5, 0.06)
        bar('#ff9c53', x + 10, 8.9, -29, 0.49, 0.35, 0.5, 0, true)
      }
    } else if (track.theme === 'canyon' || track.theme === 'glacier') {
      const ice = track.theme === 'glacier'
      const height = 6 + rand() * 10
      add(rock, ice ? '#7ca7c3' : '#87534f', x, height * 0.29, -25, 11, height, 7, rand() * 0.4)
      add(
        ice ? peak : rock,
        ice ? '#c4e3ef' : '#a36457',
        x + 7,
        height * 0.65,
        -47,
        15,
        height * 1.3,
        10,
        rand() * 0.35,
      )
      if (ice) {
        add(peak, '#3b747e', x - 4, 1.2, -10, 1.3, 2.4, 1.1, -0.25)
        add(peak, '#c3edf7', x + 3, 0.9, -12, 0.7, 1.6, 1, 0.3)
        add(rock, '#e2eef5', x - 2, -0.06, 7.8, 7.2, 0.45, 2)
        add(rock, '#d2e9f5', x + 3, -0.19, -8.4, 5.4, 0.68, 1.2)
      } else {
        bar('#b87e63', x, height * 0.34, -18.8, 10, 0.22, 0.25)
        bar('#c99774', x, height * 0.56, -19.5, 7, 0.26, 0.34)
      }
    } else {
      const height = 4 + rand() * 11
      bar('#563a42', x, height / 2, -23, 10, height, 7)
      bar('#462b34', x - 3, height + 2, -23, 2.6, 4, 2.6)
      bar('#915340', x, 3, -15.5, 14, 1, 1.5)
      bar('#784e44', x, 1.1, -12, 14, 0.36, 0.6)
      bar('#4b3337', x - 5, 1.48, -12, 0.23, 3, 0.35)
      bar('#ba7351', x + 1, 1.6, -12, 0.22, 3.25, 0.29, -0.75)
      bar('#784e44', x + 5, 1.48, -12, 0.24, 3, 0.35)
      bar('#ffa352', x, 2.9, -14.73, 6, 0.24, 0.14, 0, true)
      for (let j = 1; j < height; j += 1.35)
        bar('#e8753b', x + 1, j, -19.45, 3, 0.14, 0.08, 0, true)
      if (Math.round(x / 14) % 3 === 0) {
        add(cylinder, '#63414a', x + 4, 11, -31, 1.3, 22, 1.3)
        add(rock, '#563745', x + 4, 25, -31, 3, 5, 2, -0.45)
        add(rock, '#563745', x + 7, 31, -34, 4.5, 5.5, 3, -0.45)
      }
    }
  }
  for (let x = -25; x < length + 50; x += 48) {
    bar('#484457', x, 5.1, -17, 0.35, 10.2, 0.42)
    for (let y = 0; y < 10; y += 2) {
      bar('#55526a', x + 0.44, y + 1, -17, 0.14, 2.18, 0.13, -0.38)
      bar('#625c6d', x + 0.85, y + 1, -17, 0.13, 2, 0.13)
    }
    bar('#343043', x, 10.3, -17, 4.4, 1.3, 0.5)
    for (let i = 0; i < 6; i++)
      bar('#fff4ca', x - 1.65 + i * 0.66, 10.3, -16.67, 0.49, 0.75, 0.12, 0, true)
  }
  const rampColor = { small: '#a7ff91', medium: '#ffb05d', mega: '#ff5797', whoops: '#af83ff' }
  for (let lap = 0; lap < 2; lap++)
    for (const s of track.segments)
      for (const lane of s.lanes) {
        const x = lap * track.length + s.x,
          z = laneZ(lane),
          w = LANE_WIDTH - 0.04
        if (HEIGHT[s.type] || s.type === 'whoops') {
          rampLane = lane
          const offsets = surfaceOffsets(s)
          for (let k = 1; k < offsets.length; k++) {
            const start = offsets[k - 1],
              end = offsets[k],
              dx = end - start
            const a = profile(s, start).height,
              b = profile(s, end).height
            if (a < 0.0001 && b < 0.0001) continue
            const corners = [
              [0, 0, 0],
              [dx, 0, 0],
              [dx, b, 0],
              [0, a, 0],
              [0, 0, -w],
              [dx, 0, -w],
              [dx, b, -w],
              [0, a, -w],
            ]
            const geo = new T.BufferGeometry()
            geo.setAttribute('position', new T.Float32BufferAttribute(corners.flat(), 3))
            geo.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 6, 3, 6, 7, 1, 5, 6, 1, 6, 2, 4, 7, 6, 4, 6, 5])
            geo.computeVertexNormals()
            add(geo, b < a && s.knots ? '#415865' : '#635268', x + start, 0.02, z + w / 2, 1, 1, 1)
            geo.dispose()
            bar(
              b < a && s.knots ? '#9ae9ff' : rampColor[s.type],
              x + start + dx / 2,
              0.06 + (a + b) / 2,
              z + w / 2,
              Math.hypot(dx, b - a),
              0.055,
              0.07,
              Math.atan2(b - a, dx),
              true,
            )
          }
          if (s.type !== 'whoops')
            for (let j = 1; j < s.length; j += 1.55) {
              const { height, slope } = profile(s, j)
              if (height > 0.1)
                bar(
                  slope < 0 ? '#a5d8de' : '#cf9297',
                  x + j,
                  height + 0.055,
                  z,
                  slope < 0 ? 0.18 : 0.1,
                  0.04,
                  w * 0.8,
                  Math.atan(slope),
                )
            }
          rampLane = -1
        } else if (s.type === 'cool') {
          bar('#155760', x + s.length / 2, 0.037, z, s.length, 0.045, w)
          for (let i = 1; i < s.length; i += 1.3)
            for (const side of [-1, 1]) {
              const g = box.clone().rotateY(side * 0.55)
              add(g, '#69fff6', x + i, 0.08, z + side * 0.36, 1, 0.045, 0.18, 0, true)
              g.dispose()
            }
        } else {
          const slick = s.type === 'oil' ? '#181925' : '#51373c'
          for (let i = 0; i < 6; i++)
            add(
              ball,
              slick,
              x + ((i + 0.5) * s.length) / 6,
              0.032,
              z + (rand() - 0.5) * 0.3,
              s.length / 5,
              0.055,
              w * 0.51,
            )
        }
      }
  function sign(text, x, y, z, width, height) {
    const canvas = document.createElement('canvas')
    canvas.width = 384
    canvas.height = 96
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#252432'
    ctx.fillRect(0, 0, 384, 96)
    ctx.fillStyle = '#e0fc99'
    ctx.font = 'italic bold 60px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(text, 192, 70)
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    mesh(root, new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map: tex }), x, y, z)
  }
  for (let x = 50; x < length; x += 50) sign((x % track.length) + ' M', x, 1, -6.2, 3, 0.8)
  for (const x of [0, track.length, length]) {
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 2; j++)
        bar(
          (i + j) % 2 ? '#efedd7' : '#282130',
          x + j * 0.53,
          0.045,
          (i - 4.5) * 1.08,
          0.53,
          0.04,
          1.08,
          0,
          true,
        )
    for (const side of [-1, 1]) bar('#606273', x, 2.9, side * 5.8, 0.25, 5.8, 0.25)
    bar('#b3ff9e', x, 5.75, 0, 0.3, 0.19, 11.8, 0, true)
    sign(x === 0 ? 'START' : x === length ? 'FINISH' : 'LAP 2', x, 3, -6.1, 4, 1)
  }
  const materials = {
    solid: new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.64,
      metalness: 0.18,
      side: T.DoubleSide,
    }),
    slick: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.13, metalness: 0.48 }),
    glow: new T.MeshBasicMaterial({ vertexColors: true }),
  }
  for (const [key, geos] of batches) {
    const [, surface, lane] = key.split(':')
    const geometry = mergeGeometries(geos)
    const material = Number(lane) < 0 ? materials[surface] : materials[surface].clone()
    root.add(new T.Mesh(geometry, material))
    if (Number(lane) >= 0) {
      geometry.computeBoundingBox()
      rampSections.push({ lane: Number(lane), bounds: geometry.boundingBox, material })
    }
    geos.forEach((g) => g.dispose())
  }
  return root
}
export class RaceView {
  constructor(canvas, track, bikes) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7))
    this.scene = new T.Scene()
    const theme = ENVIRONMENTS[track.theme]
    this.scene.fog = new T.FogExp2(theme.fog, 0.01)
    const skyColor = (hex) => new T.Color(hex).convertLinearToSRGB()
    this.camera = new T.PerspectiveCamera(38, 1, 0.1, 280)
    const sky = (this.sky = new T.Mesh(
      new T.SphereGeometry(170, 48, 32),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        vertexShader:
          'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        uniforms: {
          horizon: { value: skyColor(theme.horizon) },
          sky: { value: skyColor(theme.sky) },
          orb: { value: skyColor(theme.orb) },
          style: { value: Object.keys(ENVIRONMENTS).indexOf(track.theme) },
        },
        fragmentShader: `varying vec3 dir;
          uniform vec3 horizon, sky, orb;
          uniform int style;
          void main(){
            vec3 d=normalize(dir);
            vec3 col=mix(horizon,sky,smoothstep(-.08,.30,d.y));
            float dist=distance(d,normalize(vec3(.62,.144,-1.)));
            float stripes=max(step(.27,fract(d.y*98.)),smoothstep(.15,.21,d.y));
            if(style==0 || style==1 || style==2){
              float radius=style==1?.063:.113;
              col=mix(col,orb,(1.-smoothstep(radius-.002,radius,dist))*(style==0?stripes:1.));
            }
            if(style==3){
              float band=exp(-36.*abs(d.y-.22+.07*sin(d.x*9.)));
              col+=vec3(.04,.28,.23)*band*smoothstep(-.6,.6,d.x);
            }
            if(style==4){
              col+=vec3(.15,.025,.01)*sin(15.*d.x+8.*d.y)*(1.-smoothstep(0.,.46,d.y));
            }
            gl_FragColor=vec4(col,1.);
          }`,
      }),
    ))
    this.track = track
    this.rampSections = []
    this.scene.add(
      sky,
      stadium(track, this.rampSections),
      new T.HemisphereLight(0xe8efff, theme.ground, 2.0),
    )
    this.sun = new T.DirectionalLight(theme.light, 2.8)
    this.scene.add(this.sun, this.sun.target)
    this.light = new T.PointLight(theme.rail, 65, 30)
    this.scene.add(this.light)
    // A repeating bank of animated stadium LEDs scrolls behind the grandstand.
    const display = document.createElement('canvas')
    display.width = 256
    display.height = 32
    this.panelCtx = display.getContext('2d')
    this.panelTex = new T.CanvasTexture(display)
    this.panelTex.colorSpace = T.SRGBColorSpace
    this.panels = new T.Group()
    const ledMat = new T.MeshBasicMaterial({ map: this.panelTex })
    for (let x = -72; x <= 72; x += 24)
      mesh(this.panels, box, ledMat, x, 4.55, -15.6, 16, 1.65, 0.17)
    this.scene.add(this.panels)
    this.shadows = bikes.map(() => {
      const o = mesh(
        this.scene,
        ball,
        new T.MeshBasicMaterial({
          color: 0x171426,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
        }),
        0,
        0.02,
        0,
        1.28,
        0.018,
        0.4,
      )
      return o
    })
    this.models = bikes.map((b) => {
      const m = bike(b.color)
      this.scene.add(m.root)
      return m
    })
    this.camX = 0
    this.camY = 0
    this.shake = 0
    this.particles = Array.from({ length: 90 }, () => {
      const p = mesh(this.scene, box, mat(0xffffff, true), 0, 0, 0, 0.08, 0.08, 0.08)
      p.visible = false
      return p
    })
    this.pindex = 0
  }
  spray(b, color, n, crash = false) {
    for (let i = 0; i < n; i++) {
      const p = this.particles[this.pindex++ % this.particles.length]
      p.visible = true
      p.material.color.set(color)
      p.position.set(b.x - 0.95, b.y + 0.5, laneZ(b.lane))
      p.scale.set(0.08 + Math.random() * 0.15, 0.07, 0.07)
      p.userData = {
        life: 0.24 + Math.random() * 0.38,
        vx: -2 - Math.random() * 7,
        vy: Math.random() * (crash ? 10 : 4),
        vz: (Math.random() - 0.5) * 3,
      }
    }
  }
  draw(bikes, id, dt, t) {
    const me = bikes[id],
      c = this.renderer.domElement
    const w = c.clientWidth,
      h = c.clientHeight
    if (this.w !== w || this.h !== h) {
      this.w = w
      this.h = h
      this.renderer.setSize(w, h, false)
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
    }
    for (const { lane, bounds, material } of this.rampSections) {
      const occludes =
        lane > me.lane + 0.25 &&
        me.x >= bounds.min.x - 2 &&
        me.x <= bounds.max.x + 6 &&
        me.y + 0.4 < bounds.max.y
      material.transparent = occludes
      material.depthWrite = !occludes
      material.opacity = occludes ? 0.13 : 1
    }
    bikes.forEach((b, i) => {
      const m = this.models[i],
        crash = b.crashed > 0 ? (1.5 - b.crashed) / 1.5 : 0
      const shadow = this.shadows[i],
        ground = terrain(this.track, b.x, b.lane)
      shadow.position.set(b.x, ground.height + 0.055, laneZ(b.lane))
      shadow.rotation.z = Math.atan(ground.slope)
      shadow.material.opacity = 0.51 / (1 + Math.max(0, b.y - ground.height) * 0.32)
      m.root.position.set(b.x, b.y, laneZ(b.lane))
      m.chassis.rotation.z = b.crashed ? crash * 7 : b.pitch
      m.chassis.position.y = b.crashed ? Math.sin(crash * Math.PI) * 0.85 : 0
      m.rider.position.set(crash * 1.5, Math.sin(crash * Math.PI) * 2.4, crash * 0.62)
      m.rider.rotation.z = b.crashed ? -crash * 4 : b.pitch * 0.85
      const flashing = b.lock && Math.sin(t * 22) > 0
      m.neon.color.set(flashing ? '#ff252a' : b.color)
      m.paint.emissive.set(flashing ? '#f72532' : '#000000')
      for (const wheel of m.wheels) wheel.rotation.z -= b.speed * dt * 2
      if (b.turbo) this.spray(b, Math.random() > 0.45 ? '#5ce9ff' : '#ff9053', 1)
      if (m.seq !== b.seq) {
        m.seq = b.seq
        if (['clean', 'hard', 'wipeout'].includes(b.event)) {
          this.spray(
            b,
            b.event === 'clean' ? '#91ff8e' : '#ffad64',
            b.event === 'wipeout' ? 26 : 12,
            b.event === 'wipeout',
          )
          if (i === id)
            this.shake = b.event === 'wipeout' ? 0.45 : b.event === 'hard' ? 0.22 : 0.035
        }
      }
    })
    for (const p of this.particles)
      if (p.visible) {
        const a = p.userData
        a.life -= dt
        p.visible = a.life > 0
        p.position.x += a.vx * dt
        p.position.y += a.vy * dt
        p.position.z += a.vz * dt
        a.vy -= 12 * dt
      }
    const follow = 1 - Math.exp(-dt * 8)
    const end = me.finish !== null
    this.camX +=
      (me.x + (end ? -1 : me.speed * Math.min(0.31, this.camera.aspect * 0.2)) - this.camX) * follow
    this.camY += (me.y * 0.46 - this.camY) * follow
    this.shake *= Math.exp(-dt * 7)
    const panelTick = Math.floor(t * 7)
    if (this.panelTick !== panelTick) {
      this.panelTick = panelTick
      const ctx = this.panelCtx
      ctx.fillStyle = '#28273a'
      ctx.fillRect(0, 0, 256, 32)
      ctx.fillStyle = '#e7eba7'
      ctx.font = 'italic bold 21px sans-serif'
      ctx.fillText(this.track.name.toUpperCase(), 12, 24, 149)
      for (let j = 0; j < 4; j++) {
        const x = 169 + j * 19
        ctx.fillStyle = (j + panelTick) % 4 === 0 ? '#e6ffa2' : '#597a77'
        ctx.beginPath()
        ctx.moveTo(x, 5)
        ctx.lineTo(x + 10, 16)
        ctx.lineTo(x, 27)
        ctx.lineTo(x + 7, 27)
        ctx.lineTo(x + 17, 16)
        ctx.lineTo(x + 7, 5)
        ctx.fill()
      }
      this.panelTex.needsUpdate = true
    }
    this.panels.position.x = 24 * Math.round(me.x / 24)
    const back = (this.camera.aspect < 1.1 ? 28 : 22) + me.speed * 0.13 + me.y * 0.6
    this.camera.position.set(
      this.camX + (end ? 6 : -4),
      6.4 + this.camY + this.shake * Math.sin(t * 81),
      back,
    )
    this.camera.lookAt(this.camX + 2.5, 2.55 + this.camY + this.shake * Math.cos(t * 71), 0)
    this.sky.position.copy(this.camera.position)
    this.light.position.set(me.x + 5, 6, -3)
    this.sun.position.set(me.x + 18, 22, 9 + 2 * Math.sin(t * 0.3))
    this.sun.target.position.set(me.x, 0, 0)
    this.renderer.render(this.scene, this.camera)
  }
  dispose() {
    const geometries = new Set(),
      materials = new Set()
    this.scene.traverse((o) => {
      if (o.isMesh) {
        geometries.add(o.geometry)
        materials.add(o.material)
      }
    })
    for (const g of geometries) if (![box, ball, cylinder].includes(g)) g.dispose()
    for (const m of materials) {
      m.map?.dispose()
      m.dispose()
    }
    this.renderer.dispose()
  }
}
