import { describe, expect, it } from 'vitest'
import { getTileRect, resizeTile } from './tileLayout.js'

describe('getTileRect', () => {
  it('places a tile within the free space', () => {
    const rect = getTileRect({ width: 200, aspectRatio: 2, x: 0.5, y: 1 }, { width: 1000, height: 600 })
    expect(rect).toMatchObject({ width: 200, left: 400, top: 500, maxLeft: 800, maxTop: 500 })
  })

  it('shrinks a tile that would not fit, keeping its aspect ratio', () => {
    const rect = getTileRect({ width: 800, aspectRatio: 1, x: 0, y: 0 }, { width: 1000, height: 300 })
    expect(rect.width).toBe(300)
    expect(rect.maxTop).toBe(0)
  })
})

describe('resizeTile', () => {
  const workspace = { width: 1000, height: 600 }
  const start = { width: 200, left: 100, top: 100 }

  it('grows from the top-left corner', () => {
    expect(resizeTile(start, 300, 2, workspace)).toEqual({
      width: 300,
      left: 100,
      top: 100,
      x: 100 / 700,
      y: 100 / 450,
    })
  })

  it('stops at the edge of the workspace', () => {
    expect(resizeTile(start, 5000, 2, workspace).width).toBe(900)
    expect(resizeTile(start, 5000, 1, workspace).width).toBe(500)
  })

  it('never gets narrower than 80px', () => {
    expect(resizeTile(start, 5, 2, workspace).width).toBe(80)
  })

  it('moves a tile inward when the minimum size would not fit', () => {
    const rect = resizeTile({ width: 80, left: 950, top: 0 }, 70, 2, workspace)
    expect(rect).toMatchObject({ width: 80, left: 920, x: 1, y: 0 })
  })
})
