import { useEffect, useState } from 'react'
import {
  repeatDirectionForStep,
  stepForVisibleCount,
  visibleCountForStep,
} from '../utils/beatSync.js'

export const REVEAL_INTERVAL_OPTIONS = [1, 3, 5, 10]

// `suspended` stops the interval timer while another clock (music sync)
// drives the reveal.
function useRevealMode(totalCount, { suspended = false } = {}) {
  const [enabled, setEnabled] = useState(false)
  const [intervalSeconds, setIntervalSeconds] = useState(3)
  const [step, setStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [repeatStyle, setRepeatStyle] = useState('reverse')
  // Bumped on manual reveals so the running timer restarts its full interval.
  const [timerKey, setTimerKey] = useState(0)

  const visibleCount = enabled
    ? visibleCountForStep(step, totalCount, repeat, repeatStyle)
    : totalCount
  const isComplete = visibleCount >= totalCount
  const isRunning =
    !suspended &&
    enabled &&
    isPlaying &&
    totalCount > 0 &&
    (repeat || !isComplete)
  // Only repeat mode needs the total inside the timer; without it, uploads
  // must not restart the countdown.
  const repeatTotal = repeat ? totalCount : null

  useEffect(() => {
    if (!isRunning) return
    const timer = setInterval(
      () => setStep((current) => current + 1),
      intervalSeconds * 1000,
    )
    return () => clearInterval(timer)
  }, [isRunning, intervalSeconds, timerKey, repeatTotal])

  // The initial reveal-mode state: first video visible, timer paused.
  function restoreInitial() {
    setStep(1)
    setIsPlaying(false)
  }

  function setRevealEnabled(next) {
    setEnabled(next)
    restoreInitial()
  }

  function start() {
    if (visibleCount === 0) setStep(1)
    setIsPlaying(true)
  }

  function pause() {
    setIsPlaying(false)
  }

  function toggle() {
    if (isRunning) pause()
    else start()
  }

  function revealNext() {
    if (!enabled || totalCount === 0) return
    if (isComplete && !repeat) return
    setStep((current) => (repeat ? current + 1 : Math.min(current + 1, totalCount)))
    setTimerKey((key) => key + 1)
  }

  function setRepeatEnabled(next) {
    // Keep the current count when leaving a reverse pass, then reveal forward
    // from there until everything is visible.
    if (!next && repeat) {
      setStep((current) =>
        visibleCountForStep(current, totalCount, true, repeatStyle),
      )
    }
    setRepeat(next)
  }

  function setRepeatStyleEnabled(next) {
    if (next !== 'reverse' && next !== 'clear') return
    setStep((current) => {
      const shown = visibleCountForStep(current, totalCount, repeat, repeatStyle)
      return stepForVisibleCount(shown, totalCount)
    })
    setRepeatStyle(next)
  }

  function reset() {
    setStep(0)
    setIsPlaying(false)
  }

  // Videos are revealed in list order, so removing a revealed one must shrink
  // the count; otherwise the next hidden video would appear in its place.
  function handleRemoved(index) {
    if (totalCount <= 1) {
      restoreInitial()
      return
    }
    if (enabled) {
      setVisibleCount(index < visibleCount ? visibleCount - 1 : visibleCount, totalCount - 1)
    }
  }

  // For changes that add or remove items elsewhere in the list (undo, redo):
  // sets how many items are shown.
  function setVisibleCount(count, nextTotal = totalCount) {
    if (!enabled) return
    setStep((current) => {
      const direction = repeat && repeatStyle === 'reverse'
        ? repeatDirectionForStep(current, totalCount)
        : 'forward'
      return stepForVisibleCount(Math.max(0, count), nextTotal, direction)
    })
  }

  return {
    enabled,
    repeat,
    repeatStyle,
    intervalSeconds,
    visibleCount,
    totalCount,
    isRunning,
    isComplete,
    setEnabled: setRevealEnabled,
    setRepeat: setRepeatEnabled,
    setRepeatStyle: setRepeatStyleEnabled,
    setIntervalSeconds,
    start,
    pause,
    toggle,
    revealNext,
    reset,
    restoreInitial,
    handleRemoved,
    setVisibleCount,
  }
}

export default useRevealMode
