import { memo, useEffect, useRef, useState } from 'react'
import { NO_VIDEO_PICTURE_MESSAGE, describeLoadError } from '../utils/mediaFiles.js'
import { MIN_TILE_WIDTH, getTileRect, resizeTile } from '../utils/tileLayout.js'
import { normalizeStyle, radiusPx } from '../utils/tileStyle.js'

const RESIZE_STEP = 10
const LARGE_RESIZE_STEP = 50
// Arrow keys follow the slider convention: right and up make the tile larger.
const RESIZE_KEYS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

/**
 * One item on the workspace. While it is dragged or resized, the element is
 * moved directly, at most once per frame, and the final position is reported
 * once at the end, so nothing else re-renders during the gesture. `actions`
 * must keep the same identity between renders for memo to help.
 */
function MediaTile({ item, workspaceWidth, workspaceHeight, isSelected, actions }) {
  const tileRef = useRef(null)
  // The running drag or resize: where it started, the latest rect, the pending
  // frame, and how to report the result.
  const gestureRef = useRef(null)
  const [activity, setActivity] = useState(null)
  const workspace = { width: workspaceWidth, height: workspaceHeight }
  const rect = getTileRect(item, workspace)
  const look = normalizeStyle(item.style)

  function reportAspectRatio(width, height) {
    if (width > 0 && height > 0) actions.setAspectRatio(item.id, width / height)
  }

  function paint(gesture) {
    gesture.frame = 0
    const element = tileRef.current
    if (!element || !gesture.next) return
    const { left, top, width } = gesture.next
    element.style.left = `${left}px`
    element.style.top = `${top}px`
    if (gesture.kind === 'resize') {
      element.style.width = `${width}px`
      element.style.setProperty(
        '--tile-radius',
        `${radiusPx(look, width, width / item.aspectRatio)}px`,
      )
    }
  }

  function startGesture(event, kind) {
    event.preventDefault()
    actions.beginGesture(item.id)
    actions.select(item.id)
    actions.bringToFront(item.id)
    event.currentTarget.setPointerCapture(event.pointerId)
    gestureRef.current = {
      kind,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      start: { left: rect.left, top: rect.top, width: rect.width },
      next: null,
      frame: 0,
      report: (next) => {
        if (kind === 'drag') actions.move(item.id, next.x, next.y)
        else actions.resize(item.id, next.width, next.x, next.y)
      },
    }
    setActivity(kind)
  }

  function runningGesture(event, kind) {
    const gesture = gestureRef.current
    return gesture?.kind === kind && gesture.pointerId === event.pointerId ? gesture : null
  }

  function schedule(gesture, next) {
    gesture.next = next
    if (!gesture.frame) gesture.frame = requestAnimationFrame(() => paint(gesture))
  }

  function endGesture(gesture) {
    cancelAnimationFrame(gesture.frame)
    gestureRef.current = null
    if (gesture.next) {
      paint(gesture)
      gesture.report(gesture.next)
    }
    setActivity(null)
  }

  // Reveal mode can hide a tile while it is being dragged; keep where it got to.
  useEffect(
    () => () => {
      const gesture = gestureRef.current
      gestureRef.current = null
      if (!gesture) return
      cancelAnimationFrame(gesture.frame)
      if (gesture.next) gesture.report(gesture.next)
    },
    [],
  )

  function handlePointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (gestureRef.current) return
    if (event.target.closest('button, .media-tile__resize')) return
    startGesture(event, 'drag')
  }

  function handlePointerMove(event) {
    const gesture = runningGesture(event, 'drag')
    if (!gesture) return
    const { start } = gesture
    const left = clamp(start.left + event.clientX - gesture.startX, 0, rect.maxLeft)
    const top = clamp(start.top + event.clientY - gesture.startY, 0, rect.maxTop)
    schedule(gesture, {
      left,
      top,
      x: rect.maxLeft > 0 ? left / rect.maxLeft : item.x,
      y: rect.maxTop > 0 ? top / rect.maxTop : item.y,
    })
  }

  function handlePointerEnd(event) {
    const gesture = runningGesture(event, 'drag')
    if (gesture) endGesture(gesture)
  }

  function handleResizeStart(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.stopPropagation()
    if (gestureRef.current) return
    startGesture(event, 'resize')
  }

  // Only the width is stored; the height always follows the aspect ratio.
  function handleResizeMove(event) {
    const gesture = runningGesture(event, 'resize')
    if (!gesture) return
    event.stopPropagation()
    const { start } = gesture
    const aspect = item.aspectRatio
    const proposed = Math.max(
      start.width + event.clientX - gesture.startX,
      (start.width / aspect + event.clientY - gesture.startY) * aspect,
    )
    schedule(gesture, resizeTile(start, proposed, aspect, workspace))
  }

  function handleResizeEnd(event) {
    const gesture = runningGesture(event, 'resize')
    if (!gesture) return
    event.stopPropagation()
    endGesture(gesture)
  }

  function handleResizeKey(event) {
    const direction = RESIZE_KEYS[event.key]
    if (!direction || event.ctrlKey || event.metaKey || event.altKey) return
    // Also stops the arrow from revealing the next item.
    event.preventDefault()
    if (gestureRef.current) return
    const step = event.shiftKey ? LARGE_RESIZE_STEP : RESIZE_STEP
    const next = resizeTile(rect, rect.width + direction * step, item.aspectRatio, workspace)
    actions.select(item.id)
    if (Math.abs(next.width - rect.width) < 0.01) return
    actions.nudgeSize(item.id, next.width, next.x, next.y)
  }

  const mediaStyle = { aspectRatio: item.aspectRatio }

  return (
    <figure
      ref={tileRef}
      className={`media-tile${activity === 'drag' ? ' media-tile--dragging' : ''}${
        activity === 'resize' ? ' media-tile--resizing' : ''
      }${isSelected ? ' media-tile--selected' : ''}`}
      data-item-id={item.id}
      style={{
        width: rect.width,
        left: rect.left,
        top: rect.top,
        zIndex: item.zIndex,
        opacity: look.opacity,
        '--tile-radius': `${radiusPx(look, rect.width, rect.width / item.aspectRatio)}px`,
        transform: look.rotation ? `rotate(${look.rotation}deg)` : undefined,
        boxShadow: look.shadow ? undefined : 'none',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      {item.loadError ? (
        <div
          className="media-tile__failed"
          style={mediaStyle}
          role="img"
          aria-label={`${item.name} could not be displayed`}
        >
          <span className="media-tile__failed-icon" aria-hidden="true">
            !
          </span>
          <span>Can't display this file</span>
        </div>
      ) : item.type === 'video' ? (
        <video
          className="media-tile__media"
          src={item.url}
          style={mediaStyle}
          autoPlay
          muted
          loop
          playsInline
          disablePictureInPicture
          onLoadedMetadata={(event) => {
            const { videoWidth, videoHeight } = event.currentTarget
            if (videoWidth === 0 || videoHeight === 0) {
              actions.reportLoadError(item.id, NO_VIDEO_PICTURE_MESSAGE)
            } else {
              reportAspectRatio(videoWidth, videoHeight)
            }
          }}
          onError={(event) =>
            actions.reportLoadError(
              item.id,
              describeLoadError('video', event.currentTarget.error?.code),
            )
          }
        />
      ) : (
        <img
          className="media-tile__media"
          src={item.url}
          alt={item.name}
          style={mediaStyle}
          draggable={false}
          onLoad={(event) =>
            reportAspectRatio(
              event.currentTarget.naturalWidth,
              event.currentTarget.naturalHeight,
            )
          }
          onError={() => actions.reportLoadError(item.id, describeLoadError('image'))}
        />
      )}
      <figcaption className="media-tile__caption">{item.name}</figcaption>
      <button
        type="button"
        className="media-tile__remove"
        aria-label={`Remove ${item.name}`}
        title={`Remove ${item.name}`}
        onClick={() => actions.remove(item.id)}
      >
        ×
      </button>
      <span
        className="media-tile__resize"
        role="slider"
        tabIndex={0}
        aria-label={`Resize ${item.name}`}
        aria-valuemin={Math.round(Math.min(MIN_TILE_WIDTH, rect.width))}
        aria-valuemax={Math.round(Math.max(workspaceWidth, rect.width))}
        aria-valuenow={Math.round(rect.width)}
        aria-valuetext={`${Math.round(rect.width)} pixels wide`}
        title={`Resize ${item.name} (drag, or use the arrow keys)`}
        onKeyDown={handleResizeKey}
        onPointerDown={handleResizeStart}
        onPointerMove={handleResizeMove}
        onPointerUp={handleResizeEnd}
        onPointerCancel={handleResizeEnd}
      />
    </figure>
  )
}

export default memo(MediaTile)
