import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import MediaTile from './MediaTile.jsx'

function useElementSize(ref) {
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return size
}

// Functions that never change but always call the latest handlers, so memoized
// tiles don't re-render with their parent.
function createStableActions(handlers) {
  let latest = handlers
  const actions = Object.fromEntries(
    Object.keys(handlers).map((name) => [name, (...args) => latest[name](...args)]),
  )
  return {
    actions,
    update: (next) => {
      latest = next
    },
  }
}

function useStableActions(handlers) {
  const [stable] = useState(() => createStableActions(handlers))
  useLayoutEffect(() => {
    stable.update(handlers)
  })
  return stable.actions
}

function Workspace({
  items,
  selectedId,
  onSelectItem,
  showPlaceholder,
  background,
  tileActions,
  onDropFiles,
}) {
  const ref = useRef(null)
  const size = useElementSize(ref)
  const actions = useStableActions(tileActions)
  const [isDropTarget, setIsDropTarget] = useState(false)

  function carriesFiles(event) {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files')
  }

  function handleDragOver(event) {
    if (!carriesFiles(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setIsDropTarget(true)
  }

  function handleDragLeave(event) {
    // Leaving for a child tile still counts as being over the workspace.
    if (!event.currentTarget.contains(event.relatedTarget)) setIsDropTarget(false)
  }

  function handleDrop(event) {
    if (!carriesFiles(event)) return
    event.preventDefault()
    setIsDropTarget(false)
    const files = Array.from(event.dataTransfer.files)
    if (files.length > 0) onDropFiles(files)
  }

  const style = background
    ? { backgroundImage: `url("${background.url}")` }
    : undefined

  return (
    <main
      className={`workspace${isDropTarget ? ' workspace--drop' : ''}`}
      style={style}
      ref={ref}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onSelectItem(null)
      }}
    >
      {showPlaceholder && (
        <p className="workspace__empty">
          Upload or drop videos, images, or a soundtrack here to start your collage.
        </p>
      )}
      {size.width > 0 &&
        items.map((item) => (
          <MediaTile
            key={item.id}
            item={item}
            workspaceWidth={size.width}
            workspaceHeight={size.height}
            isSelected={item.id === selectedId}
            actions={actions}
          />
        ))}
    </main>
  )
}

export default Workspace
