import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_TILE_STYLE } from './tileStyle.js'
import { canvasToPngBlob, exportCollagePng } from './exportCollagePng.js'

class MockVideo {
  constructor(id) {
    this.id = id
    this.videoWidth = 640
    this.videoHeight = 360
    this.readyState = 4
    this.currentTime = 12.5
    this.paused = false
  }
}

function drawingContext(drawOrder) {
  const gradient = { addColorStop: vi.fn() }
  return {
    setTransform: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    clip: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    getTransform: () => ({
      a: 1,
      b: 0,
      inverse: () => ({ a: 1, b: 0 }),
    }),
    drawImage: (media) => drawOrder.push(media.id),
  }
}

function item(id, zIndex) {
  return {
    id,
    type: id.startsWith('video') ? 'video' : 'image',
    x: 0,
    y: 0,
    width: 320,
    aspectRatio: 16 / 9,
    zIndex,
    style: {
      ...DEFAULT_TILE_STYLE,
      rotation: zIndex * 5,
      radius: 0.2,
      opacity: 0.8,
    },
  }
}

describe('PNG export', () => {
  let canvas
  let ctx
  let drawOrder
  let link
  let mediaById

  beforeEach(() => {
    vi.useFakeTimers()
    drawOrder = []
    ctx = drawingContext(drawOrder)
    canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => ctx),
      toBlob: vi.fn((callback, type) => callback(new Blob(['png'], { type }))),
    }
    link = { click: vi.fn(), remove: vi.fn(), href: '', download: '' }
    mediaById = new Map()
    vi.stubGlobal('HTMLVideoElement', MockVideo)
    vi.stubGlobal('HTMLMediaElement', { HAVE_CURRENT_DATA: 2 })
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }))
    vi.stubGlobal('document', {
      documentElement: {},
      body: { appendChild: vi.fn() },
      createElement: vi.fn((tag) => (tag === 'canvas' ? canvas : link)),
    })
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:png-download'),
      revokeObjectURL: vi.fn(),
    })
    vi.stubGlobal('MediaRecorder', vi.fn(() => {
      throw new Error('PNG must not construct MediaRecorder')
    }))
    vi.stubGlobal('AudioContext', vi.fn(() => {
      throw new Error('PNG must not construct AudioContext')
    }))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  function workspace() {
    return {
      getBoundingClientRect: () => ({ width: 1600, height: 900 }),
      querySelectorAll: () =>
        [...mediaById].map(([id, media]) => ({
          dataset: { itemId: id },
          querySelector: () => media,
        })),
    }
  }

  it('exports the default scene with zero visible items and cleans up', async () => {
    const result = await exportCollagePng({
      workspace: workspace(),
      items: [],
      quality: 'standard',
      frame: 'square',
    })

    expect(result).toMatchObject({
      fileName: 'multimedia-collage-maker.png',
      mimeType: 'image/png',
      width: 720,
      height: 720,
      visibleItems: 0,
    })
    expect(canvas.toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/png')
    expect(link.download).toBe('multimedia-collage-maker.png')
    expect(link.click).toHaveBeenCalledOnce()
    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
    expect(MediaRecorder).not.toHaveBeenCalled()
    expect(AudioContext).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1000)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:png-download')
  })

  it('draws only supplied visible tiles in stacking order with live styles and frames', async () => {
    const high = item('image-high', 9)
    const video = item('video-middle', 5)
    const low = item('image-low', 1)
    const liveVideo = new MockVideo(video.id)
    mediaById.set(high.id, { id: high.id, complete: true, naturalWidth: 400, naturalHeight: 300 })
    mediaById.set(video.id, liveVideo)
    mediaById.set(low.id, { id: low.id, complete: true, naturalWidth: 400, naturalHeight: 300 })
    const before = {
      currentTime: liveVideo.currentTime,
      paused: liveVideo.paused,
      order: [high, video, low].map((entry) => entry.id),
    }

    const result = await exportCollagePng({
      workspace: workspace(),
      items: [high, video, low],
      quality: 'high',
      frame: 'landscape',
    })

    expect(result).toMatchObject({ width: 1920, height: 1080, visibleItems: 3 })
    expect(drawOrder).toEqual(['image-low', 'video-middle', 'image-high'])
    expect(ctx.rotate).toHaveBeenCalledWith((low.style.rotation * Math.PI) / 180)
    expect(ctx.rotate).toHaveBeenCalledWith((high.style.rotation * Math.PI) / 180)
    expect(ctx.roundRect).toHaveBeenCalled()
    expect(ctx.globalAlpha).toBe(0.8)
    expect(liveVideo).toMatchObject({
      currentTime: before.currentTime,
      paused: before.paused,
    })
    expect([high, video, low].map((entry) => entry.id)).toEqual(before.order)
  })

  it('reports null Blob creation and still clears the canvas', async () => {
    canvas.toBlob.mockImplementation((callback) => callback(null))
    await expect(
      exportCollagePng({ workspace: workspace(), items: [], quality: 'high' }),
    ).rejects.toThrow('The PNG image could not be created')
    expect(link.click).not.toHaveBeenCalled()
    expect(canvas.width).toBe(0)
    expect(canvas.height).toBe(0)
  })
})

describe('canvasToPngBlob', () => {
  it('turns a thrown canvas failure into an accessible export error', async () => {
    await expect(
      canvasToPngBlob({
        toBlob() {
          throw new Error('canvas failed')
        },
      }),
    ).rejects.toThrow('The PNG image could not be created')
  })
})
