import { describe, expect, it } from 'vitest'
import {
  parseBpm,
  repeatDirectionForStep,
  revealAnchor,
  revealStepAt,
  stepForVisibleCount,
  visibleCountForStep,
} from './beatSync.js'

describe('parseBpm', () => {
  it('accepts values in range and rejects the rest', () => {
    expect(parseBpm('120')).toBe(120)
    expect(parseBpm('29')).toBeNull()
    expect(parseBpm('301')).toBeNull()
    expect(parseBpm('abc')).toBeNull()
  })
})

describe('revealAnchor', () => {
  it('shifts the first beat by the offset', () => {
    expect(revealAnchor(1, 250, 120)).toBeCloseTo(1.25)
  })

  it('moves to the next beat when the offset lands before the track starts', () => {
    // 120 BPM = 0.5 s beats; 0.1 s - 0.3 s = -0.2 s, so the next beat is 0.3 s.
    expect(revealAnchor(0.1, -300, 120)).toBeCloseTo(0.3)
  })
})

describe('revealStepAt', () => {
  it('counts reveal steps from the anchor', () => {
    expect(revealStepAt(0.99, 1, 60, 2)).toBe(0)
    expect(revealStepAt(1, 1, 60, 2)).toBe(1)
    expect(revealStepAt(2.99, 1, 60, 2)).toBe(1)
    expect(revealStepAt(3, 1, 60, 2)).toBe(2)
  })
})

describe('visibleCountForStep', () => {
  it('stops at the total without repeat', () => {
    expect(visibleCountForStep(0, 3, false)).toBe(0)
    expect(visibleCountForStep(5, 3, false)).toBe(3)
  })

  it('travels forward and back, then clears the collage before restarting', () => {
    expect(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((step) =>
        visibleCountForStep(step, 3, true),
      ),
    ).toEqual([1, 2, 3, 3, 2, 1, 0, 1, 2, 3])
  })

  it('can clear the collage for one step before restarting', () => {
    expect(
      [1, 2, 3, 4, 5, 6, 7, 8].map((step) =>
        visibleCountForStep(step, 3, true, 'clear'),
      ),
    ).toEqual([1, 2, 3, 0, 1, 2, 3, 0])
  })

  it('handles zero, one, two, and larger item counts', () => {
    expect([0, 1, 2, 20].map((step) => visibleCountForStep(step, 0, true))).toEqual([
      0, 0, 0, 0,
    ])
    expect([1, 2, 3, 4].map((step) => visibleCountForStep(step, 1, true))).toEqual([
      1, 1, 0, 1,
    ])
    expect([1, 2, 3, 4, 5, 6].map((step) => visibleCountForStep(step, 2, true))).toEqual([
      1, 2, 2, 1, 0, 1,
    ])
    expect([1, 5, 6, 10, 11, 12].map((step) => visibleCountForStep(step, 5, true))).toEqual([
      1, 5, 5, 1, 0, 1,
    ])
  })

  it('maps a visible count back to either direction after item changes', () => {
    expect(repeatDirectionForStep(5, 3)).toBe('reverse')
    expect(visibleCountForStep(stepForVisibleCount(2, 4, 'reverse'), 4, true)).toBe(2)
    expect(repeatDirectionForStep(stepForVisibleCount(2, 4, 'reverse'), 4)).toBe(
      'reverse',
    )
    expect(stepForVisibleCount(2, 4, 'forward')).toBe(2)
  })

  it('turns repeat off by continuing forward from the current reverse count', () => {
    const reverseCount = visibleCountForStep(5, 3, true)
    const forwardStep = stepForVisibleCount(reverseCount, 3)
    expect([forwardStep, forwardStep + 1].map((step) => visibleCountForStep(step, 3, false))).toEqual([
      2, 3,
    ])
  })

  it('holds the top when repeat is enabled after a completed sequence', () => {
    expect(visibleCountForStep(3, 3, true)).toBe(3)
    expect(visibleCountForStep(4, 3, true)).toBe(3)
    expect(visibleCountForStep(5, 3, true)).toBe(2)
  })

  it('preserves both directions across add, remove, undo, and redo counts', () => {
    for (const direction of ['forward', 'reverse']) {
      const afterAdd = stepForVisibleCount(2, 4, direction)
      expect(visibleCountForStep(afterAdd, 4, true)).toBe(2)
      expect(repeatDirectionForStep(afterAdd, 4)).toBe(direction)

      const afterRemove = stepForVisibleCount(1, 2, direction)
      expect(visibleCountForStep(afterRemove, 2, true)).toBe(1)
      expect(repeatDirectionForStep(afterRemove, 2)).toBe(direction)

      const afterUndo = stepForVisibleCount(3, 4, direction)
      const afterRedo = stepForVisibleCount(2, 3, direction)
      expect(visibleCountForStep(afterUndo, 4, true)).toBe(3)
      expect(visibleCountForStep(afterRedo, 3, true)).toBe(2)
    }
  })
})
