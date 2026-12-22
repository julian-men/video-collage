import { describe, expect, it } from 'vitest'
import { drawerHeight, nextDrawerState, settleDrawer, stepDrawerState } from './drawer.js'

describe('drawer', () => {
  it('has a height for each state', () => {
    expect(drawerHeight('closed', 800)).toBe(76)
    expect(drawerHeight('half', 800)).toBe(400)
    expect(drawerHeight('expanded', 800)).toBe(736)
  })

  it('cycles when tapped', () => {
    expect(nextDrawerState('closed')).toBe('half')
    expect(nextDrawerState('half')).toBe('expanded')
    expect(nextDrawerState('expanded')).toBe('closed')
  })

  it('steps up and down without wrapping', () => {
    expect(stepDrawerState('closed', 1)).toBe('half')
    expect(stepDrawerState('expanded', 1)).toBe('expanded')
    expect(stepDrawerState('closed', -1)).toBe('closed')
  })

  it('settles on the nearest state after a drag', () => {
    expect(settleDrawer('closed', 700, 800)).toBe('expanded')
    expect(settleDrawer('expanded', 100, 800)).toBe('closed')
    expect(settleDrawer('half', 420, 800)).toBe('half')
  })

  it('moves one state for a short but deliberate drag', () => {
    expect(settleDrawer('closed', 150, 800)).toBe('half')
    expect(settleDrawer('half', 330, 800)).toBe('closed')
  })
})
