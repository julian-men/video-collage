import { describe, expect, it } from 'vitest'
import {
  exportSettingsSummary,
  exportSummary,
  mediaSummary,
  revealSummary,
  soundtrackSummary,
  tileSummary,
} from './panelSummary.js'

describe('mediaSummary', () => {
  it('counts media and mentions a background', () => {
    expect(mediaSummary(0, false)).toBe('Nothing added')
    expect(mediaSummary(1, false)).toBe('1 item')
    expect(mediaSummary(4, false)).toBe('4 media')
    expect(mediaSummary(4, true)).toBe('4 media · Background')
    expect(mediaSummary(0, true)).toBe('Background only')
  })
})

describe('tileSummary', () => {
  it('names the selected tile', () => {
    expect(tileSummary({ name: 'cat.png' })).toBe('cat.png')
    expect(tileSummary(null)).toBe('None selected')
  })
})

describe('soundtrackSummary', () => {
  const track = { name: 'song.mp3' }
  const ready = { track, pendingName: null, analysis: { status: 'done' }, bpm: 120 }

  it('shows the tempo', () => {
    expect(soundtrackSummary(ready)).toBe('120 BPM')
    expect(soundtrackSummary({ ...ready, bpm: 98.54 })).toBe('98.5 BPM')
  })

  it('shows what is happening or missing', () => {
    expect(soundtrackSummary({ ...ready, track: null })).toBe('None')
    expect(soundtrackSummary({ ...ready, pendingName: 'b.mp3' })).toBe('Checking file…')
    expect(soundtrackSummary({ ...ready, bpm: null })).toBe('BPM needed')
    expect(
      soundtrackSummary({ ...ready, bpm: null, analysis: { status: 'analyzing' } }),
    ).toBe('Finding tempo…')
  })
})

describe('revealSummary', () => {
  const base = { enabled: true, synced: false, intervalSeconds: 3, repeat: false, repeatStyle: 'reverse' }

  it('describes the clock and the repeat style', () => {
    expect(revealSummary({ ...base, enabled: false })).toBe('Off')
    expect(revealSummary(base)).toBe('Every 3 s')
    expect(revealSummary({ ...base, synced: true, repeat: true })).toBe('Music sync · Ping-pong')
    expect(revealSummary({ ...base, repeat: true, repeatStyle: 'clear' })).toBe(
      'Every 3 s · Restart',
    )
  })
})

describe('export summaries', () => {
  const settings = { format: 'mp4', quality: 'high', frame: 'landscape', length: 'full' }
  const idle = { settings, isExporting: false, progress: null, error: null, wasCancelled: false }

  it('lists the settings', () => {
    expect(exportSettingsSummary(settings)).toBe('MP4 · High · 16:9 · Full soundtrack')
    expect(exportSettingsSummary({ ...settings, frame: 'workspace', length: 'short' })).toBe(
      'MP4 · High · Workspace · 5 seconds',
    )
    expect(exportSettingsSummary({ ...settings, format: 'png' })).toBe('PNG · High · 16:9')
  })

  it('reports a running, failed, or cancelled export instead', () => {
    expect(exportSummary(idle)).toBe('MP4 · High · 16:9 · Full soundtrack')
    expect(exportSummary({ ...idle, isExporting: true })).toBe('Exporting…')
    expect(
      exportSummary({ ...idle, isExporting: true, progress: { elapsed: 2, duration: 5 } }),
    ).toBe('Exporting… 40%')
    expect(exportSummary({ ...idle, error: 'x' })).toBe('Export failed')
    expect(exportSummary({ ...idle, wasCancelled: true })).toBe('Export cancelled')
  })
})
