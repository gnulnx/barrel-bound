// Gate tiles reference each other. Wire snapshots use coordinates into the static sector map.
const point = (tile) => [tile.x, tile.y]
export const hopBits = { nw: 1, ne: 2, sw: 4, se: 8 }

export function captureFlight(run) {
  return {
    index: run.index,
    score: run.score,
    energy: run.energy,
    combo: run.combo,
    elapsed: run.elapsed,
    patrolTime: run.patrolTime,
    stun: run.stun,
    charges: [...run.tiles.values()].map((tile) => tile.charge),
    couriers: run.couriers.map(({ tile, jump, protected: shield }) => ({
      at: point(tile),
      shield,
      jump: jump && { to: point(jump.to), elapsed: jump.elapsed },
    })),
    meteor: run.meteor && { ...run.meteor, tile: point(run.meteor.tile) },
    ripple: run.ripple && { ...run.ripple, at: point(run.ripple.at) },
  }
}

export function applyFlight(run, state) {
  if (run.index !== state.index) run.enter(state.index)
  for (const key of ['score', 'energy', 'combo', 'elapsed', 'patrolTime', 'stun'])
    run[key] = state[key]
  let i = 0
  for (const tile of run.tiles.values()) {
    const value = state.charges[i++]
    if (value > tile.charge) tile.flash = 0.5
    else tile.flash = Math.max(0, tile.flash - 0.033)
    tile.charge = value
  }
  run.couriers = state.couriers.map(({ at, jump, shield }) => {
    const tile = run.tile(...at)
    return {
      tile,
      protected: shield,
      jump: jump && { from: tile, to: run.tile(...jump.to), elapsed: jump.elapsed },
    }
  })
  run.meteor = state.meteor && { ...state.meteor, tile: run.tile(...state.meteor.tile) }
  run.ripple = state.ripple && { ...state.ripple, at: run.tile(...state.ripple.at) }
}
