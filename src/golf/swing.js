export const CENTER = 0.2
const BACKSWING_MS = 1350
const STRIKE_MS = 530
const FOLLOW_THROUGH_MS = 210

export function swingTiming(swing, now) {
  const elapsed = Math.max(0, now - swing.start)
  if (swing.phase === 'power') {
    const power = Math.min(1, elapsed / BACKSWING_MS) ** 1.4
    return {
      power,
      position: CENTER + (1 - CENTER) * power,
      expired: elapsed > BACKSWING_MS + 220,
    }
  }
  const error = Math.max(-1, Math.min(1, (elapsed - STRIKE_MS) / FOLLOW_THROUGH_MS))
  const position =
    elapsed <= STRIKE_MS
      ? CENTER + Math.max(0.25, (1 - CENTER) * swing.power) * (1 - elapsed / STRIKE_MS)
      : CENTER * (1 - error)
  return { error, position, expired: elapsed > STRIKE_MS + FOLLOW_THROUGH_MS }
}
