import { describe, expect, it } from 'vitest'
import {
  EXPORT_FORMATS,
  EXPORT_FRAMES,
  exportFileName,
  exportFrameLayout,
} from './exportSettings.js'

describe('exportFrameLayout', () => {
  it('matches the workspace shape by default', () => {
    const layout = exportFrameLayout(1400, 900, 'workspace', 'high')
    expect(layout).toMatchObject({ width: 1680, height: 1080, offsetX: 0, offsetY: 0 })
    expect(layout.scale).toBeCloseTo(1.2)
  })

  it('makes a full-size portrait frame and letterboxes a landscape workspace', () => {
    const layout = exportFrameLayout(1400, 900, 'portrait', 'high')
    expect(layout).toMatchObject({ width: 1080, height: 1920, offsetX: 0 })
    expect(layout.offsetY).toBeGreaterThan(0)
    expect(layout.offsetY * 2 + 900 * layout.scale).toBeCloseTo(1920)
  })

  it('makes a square frame from the short side', () => {
    expect(exportFrameLayout(1400, 900, 'square', 'standard')).toMatchObject({
      width: 720,
      height: 720,
    })
  })

  it('uses portrait bounds for a portrait workspace', () => {
    expect(exportFrameLayout(900, 1400, 'workspace', 'high')).toMatchObject({
      width: 1080,
      height: 1680,
    })
  })

  it('always produces even sizes', () => {
    for (const quality of ['standard', 'high']) {
      for (const frame of Object.keys(EXPORT_FRAMES)) {
        const { width, height } = exportFrameLayout(1333, 777, frame, quality)
        expect(width % 2).toBe(0)
        expect(height % 2).toBe(0)
      }
    }
  })

  it('sizes PNG Standard and High exports for every frame shape', () => {
    const expected = {
      standard: {
        workspace: [1280, 720],
        landscape: [1280, 720],
        portrait: [720, 1280],
        square: [720, 720],
      },
      high: {
        workspace: [1920, 1080],
        landscape: [1920, 1080],
        portrait: [1080, 1920],
        square: [1080, 1080],
      },
    }
    for (const quality of Object.keys(expected)) {
      for (const frame of Object.keys(EXPORT_FRAMES)) {
        const { width, height } = exportFrameLayout(1600, 900, frame, quality)
        expect([width, height]).toEqual(expected[quality][frame])
      }
    }
  })

  it('defines the PNG still-image option and filename', () => {
    expect(EXPORT_FORMATS.png).toMatchObject({
      label: 'PNG',
      optionLabel: 'PNG — still image',
      container: 'image/png',
    })
    expect(exportFileName('png')).toBe('multimedia-collage-maker.png')
  })
})
