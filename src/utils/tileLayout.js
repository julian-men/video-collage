// Converts an item's stored width and 0–1 position into pixels, shrinking it
// (without changing its aspect ratio) if it would not fit the workspace.
export function getTileRect(item, workspace) {
  const width = Math.max(
    0,
    Math.min(item.width, workspace.width, workspace.height * item.aspectRatio),
  )
  const height = width / item.aspectRatio
  const maxLeft = Math.max(0, workspace.width - width)
  const maxTop = Math.max(0, workspace.height - height)
  return {
    width,
    left: item.x * maxLeft,
    top: item.y * maxTop,
    maxLeft,
    maxTop,
    workspaceWidth: workspace.width,
    workspaceHeight: workspace.height,
  }
}

export const MIN_TILE_WIDTH = 80

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

/**
 * Resizes a tile from its lower-right corner. `start` is its pixel rect when
 * the resize began. The top-left corner stays put unless the minimum size
 * forces it inward. Returns pixels plus the 0–1 position to store.
 */
export function resizeTile(start, proposedWidth, aspectRatio, workspace) {
  const fitWidth = Math.min(workspace.width, workspace.height * aspectRatio)
  const minWidth = Math.min(MIN_TILE_WIDTH, fitWidth)
  const maxWidth = Math.min(
    workspace.width - start.left,
    (workspace.height - start.top) * aspectRatio,
  )
  const width = clamp(proposedWidth, minWidth, Math.max(maxWidth, minWidth))
  const maxLeft = Math.max(0, workspace.width - width)
  const maxTop = Math.max(0, workspace.height - width / aspectRatio)
  const left = Math.min(start.left, maxLeft)
  const top = Math.min(start.top, maxTop)
  return {
    width,
    left,
    top,
    x: maxLeft > 0 ? left / maxLeft : 0,
    y: maxTop > 0 ? top / maxTop : 0,
  }
}
