import { useEffect, useRef, useState } from 'react'
import {
  drawerHeight,
  nextDrawerState,
  settleDrawer,
  stepDrawerState,
} from '../utils/drawer.js'

const DRAG_THRESHOLD = 6

/**
 * Handlers for the drawer's grip: drag it, tap it to go to the next state, or
 * use the up and down arrow keys. While dragging, the panel's height is set
 * directly; letting go hands it back to the stylesheet.
 */
function useDrawerDrag(panelRef, { enabled, state, onChange }) {
  const dragRef = useRef(null)
  const wasDragged = useRef(false)
  const [isDragging, setIsDragging] = useState(false)

  // Rotating the phone can remove the grip mid-drag, and then no pointer event
  // ever ends the drag.
  useEffect(() => {
    if (!enabled) return
    const panel = panelRef.current
    return () => {
      cancelAnimationFrame(dragRef.current?.frame)
      dragRef.current = null
      wasDragged.current = false
      panel.style.height = ''
      setIsDragging(false)
    }
  }, [enabled, panelRef])

  function handlePointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (dragRef.current) return
    const panel = panelRef.current
    event.currentTarget.setPointerCapture(event.pointerId)
    wasDragged.current = false
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: panel.offsetHeight,
      height: panel.offsetHeight,
      available: panel.offsetParent.clientHeight,
      frame: 0,
    }
  }

  function handlePointerMove(event) {
    const drag = dragRef.current
    if (drag?.pointerId !== event.pointerId) return
    const moved = drag.startY - event.clientY
    if (!wasDragged.current) {
      if (Math.abs(moved) < DRAG_THRESHOLD) return
      wasDragged.current = true
      setIsDragging(true)
    }
    drag.height = Math.min(
      Math.max(drag.startHeight + moved, drawerHeight('closed', drag.available)),
      drawerHeight('expanded', drag.available),
    )
    if (drag.frame) return
    drag.frame = requestAnimationFrame(() => {
      drag.frame = 0
      if (panelRef.current) panelRef.current.style.height = `${drag.height}px`
    })
  }

  function handlePointerEnd(event) {
    const drag = dragRef.current
    if (drag?.pointerId !== event.pointerId) return
    dragRef.current = null
    cancelAnimationFrame(drag.frame)
    if (!wasDragged.current) return
    panelRef.current.style.height = ''
    setIsDragging(false)
    onChange(settleDrawer(state, drag.height, drag.available))
  }

  function handleClick(event) {
    // A drag can end with a click too. Keyboard clicks have no detail.
    if (event.detail !== 0 && wasDragged.current) return
    onChange(nextDrawerState(state))
  }

  function handleKeyDown(event) {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    onChange(stepDrawerState(state, event.key === 'ArrowUp' ? 1 : -1))
  }

  return {
    isDragging,
    gripProps: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerEnd,
      onPointerCancel: handlePointerEnd,
      onClick: handleClick,
      onKeyDown: handleKeyDown,
    },
  }
}

export default useDrawerDrag
