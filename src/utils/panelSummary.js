import { EXPORT_FORMATS, EXPORT_FRAMES, EXPORT_QUALITIES, SHORT_EXPORT_SECONDS } from './exportSettings.js'

// One-line summaries shown on the control panel's section headers.

const REPEAT_SUMMARIES = { reverse: 'Ping-pong', clear: 'Restart' }

export function mediaSummary(count, hasBackground) {
  if (count === 0) return hasBackground ? 'Background only' : 'Nothing added'
  const media = count === 1 ? '1 item' : `${count} media`
  return hasBackground ? `${media} · Background` : media
}

export function tileSummary(item) {
  return item ? item.name : 'None selected'
}

export function soundtrackSummary({ track, pendingName, analysis, bpm }) {
  if (pendingName) return 'Checking file…'
  if (!track) return 'None'
  if (bpm !== null) return `${Math.round(bpm * 10) / 10} BPM`
  return analysis.status === 'analyzing' ? 'Finding tempo…' : 'BPM needed'
}

export function revealSummary({ enabled, synced, intervalSeconds, repeat, repeatStyle }) {
  if (!enabled) return 'Off'
  const clock = synced ? 'Music sync' : `Every ${intervalSeconds} s`
  return repeat ? `${clock} · ${REPEAT_SUMMARIES[repeatStyle]}` : clock
}

export function exportSettingsSummary({ format, quality, frame, length }) {
  const parts = [
    EXPORT_FORMATS[format].label,
    EXPORT_QUALITIES[quality].label,
    EXPORT_FRAMES[frame].shortLabel,
  ]
  if (!EXPORT_FORMATS[format].still) {
    parts.push(length === 'full' ? 'Full soundtrack' : `${SHORT_EXPORT_SECONDS} seconds`)
  }
  return parts.join(' · ')
}

export function exportPercent({ elapsed, duration }) {
  return Math.min(100, Math.floor((elapsed / duration) * 100))
}

export function exportSummary({ settings, isExporting, progress, error, wasCancelled }) {
  if (isExporting) return progress ? `Exporting… ${exportPercent(progress)}%` : 'Exporting…'
  if (error) return 'Export failed'
  if (wasCancelled) return 'Export cancelled'
  return exportSettingsSummary(settings)
}
