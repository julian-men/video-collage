import { useEffect, useState } from 'react'
import { formatTime } from '../utils/formatTime.js'

const TIME_EVENTS = ['timeupdate', 'seeking', 'seeked', 'pause', 'ended', 'emptied']

/**
 * The seek bar and time display. It follows the audio element itself, so
 * playback re-renders only this component. Give it a `key` per track.
 */
function PlaybackPosition({ audioRef, duration, onSeek }) {
  const [time, setTime] = useState(0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const update = () => setTime(audio.currentTime)
    const controller = new AbortController()
    for (const type of TIME_EVENTS) {
      audio.addEventListener(type, update, { signal: controller.signal })
    }
    update()
    return () => controller.abort()
  }, [audioRef])

  function handleChange(event) {
    const next = Number(event.target.value)
    setTime(next)
    onSeek(next)
  }

  return (
    <label className="soundtrack-controls__seek">
      <span className="soundtrack-controls__time" aria-hidden="true">
        {formatTime(time)} / {formatTime(duration)}
      </span>
      <input
        type="range"
        min="0"
        max={duration || 0}
        step="0.01"
        value={Math.min(time, duration || 0)}
        disabled={!duration}
        aria-label="Soundtrack position"
        aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}
        onChange={handleChange}
      />
    </label>
  )
}

export default PlaybackPosition
