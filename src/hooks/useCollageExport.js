import { useEffect, useRef, useState } from 'react'
import { exportCollageVideo } from '../utils/exportCollageVideo.js'
import { exportCollagePng } from '../utils/exportCollagePng.js'
import { ExportError } from '../utils/exportSettings.js'

function useCollageExport({ onError }) {
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState(null)
  // `{ elapsed, duration }` in seconds once recording starts, else null.
  const [progress, setProgress] = useState(null)
  const [wasCancelled, setWasCancelled] = useState(false)
  // State updates are async, so a ref blocks a second click in the same tick.
  const busyRef = useRef(false)
  const controllerRef = useRef(null)

  // Unmounting cancels a running export, which releases its recorder, audio,
  // streams, and timers.
  useEffect(
    () => () => {
      controllerRef.current?.abort()
      controllerRef.current = null
    },
    [],
  )

  async function exportVideo(options) {
    if (busyRef.current) return
    busyRef.current = true
    const controller = new AbortController()
    controllerRef.current = controller
    setIsExporting(true)
    setError(null)
    setProgress(null)
    setWasCancelled(false)
    try {
      const exporter = options.format === 'png' ? exportCollagePng : exportCollageVideo
      await exporter({
        ...options,
        signal: controller.signal,
        onProgress: (next) => {
          if (!controller.signal.aborted) setProgress(next)
        },
      })
    } catch (caught) {
      if (controller.signal.aborted) {
        setWasCancelled(true)
        return
      }
      const message =
        caught instanceof ExportError
          ? caught.message
          : 'Something went wrong. Please try again.'
      setError(message)
      onError(message)
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
      busyRef.current = false
      setIsExporting(false)
      setProgress(null)
    }
  }

  function cancel() {
    if (!controllerRef.current) return
    controllerRef.current.abort()
    setWasCancelled(true)
  }

  function clearError() {
    setError(null)
    setWasCancelled(false)
  }

  return { isExporting, error, progress, wasCancelled, exportVideo, cancel, clearError }
}

export default useCollageExport
