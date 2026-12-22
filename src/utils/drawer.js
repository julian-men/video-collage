// The phone layout's bottom drawer: three heights to rest at.
export const DRAWER_STATES = ['closed', 'half', 'expanded']

// Room for the grip and the title.
const CLOSED_HEIGHT = 76
const FRACTIONS = { half: 0.5, expanded: 0.92 }
// Dragging at least this far always leaves the current state.
const DELIBERATE_DRAG = 48

export function drawerHeight(state, available) {
  return state === 'closed' ? CLOSED_HEIGHT : available * FRACTIONS[state]
}

/** The same height as a CSS value. */
export function drawerCssHeight(state) {
  return state === 'closed' ? `${CLOSED_HEIGHT}px` : `${FRACTIONS[state] * 100}%`
}

export function nextDrawerState(state) {
  return DRAWER_STATES[(DRAWER_STATES.indexOf(state) + 1) % DRAWER_STATES.length]
}

export function stepDrawerState(state, delta) {
  const index = DRAWER_STATES.indexOf(state) + delta
  return DRAWER_STATES[Math.min(Math.max(index, 0), DRAWER_STATES.length - 1)]
}

/** Where the drawer rests when it is let go at `height`. */
export function settleDrawer(from, height, available) {
  const distance = (state) => Math.abs(drawerHeight(state, available) - height)
  const nearest = DRAWER_STATES.reduce((best, state) =>
    distance(state) < distance(best) ? state : best,
  )
  const moved = height - drawerHeight(from, available)
  if (nearest !== from || Math.abs(moved) < DELIBERATE_DRAG) return nearest
  return stepDrawerState(from, Math.sign(moved))
}
