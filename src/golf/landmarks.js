import * as T from 'three'
import { V, paint, rod, addMesh, random } from './geometry.js'

export function landmarks(world, terrain) {
  const { plan, height } = terrain
  const r = random(391)
  const wood = paint('#804329'),
    iron = paint('#233338'),
    stone = paint('#948473')
  const cube = new T.BoxGeometry()
  function box(parent, m, x, y, z, w, h, d) {
    const mesh = addMesh(parent, cube, m, x, y, z)
    mesh.scale.set(w, h, d)
    mesh.castShadow = true
    return mesh
  }
  function site(x, n) {
    const g = new T.Group()
    g.position.set(x, height(x, -n), -n)
    world.add(g)
    return g
  }
  if (plan.layout === 'quarry') {
    // Abandoned stiff-leg derrick and a stack of split paving blocks.
    const g = site(-12, 110)
    g.scale.setScalar(0.68)
    for (const s of [-1, 1]) {
      rod(g, wood, V(-9, -14, 8 * s), V(0, 21, 0), 0.52, 0.35)
      rod(g, iron, V(-13, -14, 11 * s), V(0, 23, 0), 0.09)
    }
    rod(g, wood, V(0, -9, 0), V(0, 24, 0), 0.72, 0.5)
    rod(g, wood, V(0, 2, 0), V(13, 15, -3), 0.57, 0.33)
    rod(g, iron, V(0, 23, 0), V(13, 15, -3), 0.12)
    rod(g, iron, V(13, 15, -3), V(13, 8, -3), 0.075)
    addMesh(g, new T.TorusGeometry(0.51, 0.13, 6, 16, 5), iron, 13, 7.55, -3)
    for (let i = 0; i < 6; i++) box(g, iron, 0, 2 + 4 * i, 0, 1.55, 0.45, 1.55)
    for (const side of [-1, 1])
      for (let j = 0; j < 49; j++) {
        const n = 23 + j * 3.2,
          x = n * 0.16 + side * (29 + r() * 4)
        box(world, stone, x, height(x, -n) - 5, -n, 3 + r() * 3, 10 + r() * 4, 3 + r()).rotation.y = r() * 0.3
      }
  }
}
