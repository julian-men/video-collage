import { drawExportFrame, drawTile } from './exportDrawing.js'
import {
  abortable,
  cancelledError,
  downloadBlob,
  liveTiles,
  loadImage,
  releaseMedia,
} from './exportMedia.js'
import {
  DEFAULT_EXPORT_FRAME,
  DEFAULT_EXPORT_QUALITY,
  ExportError,
  exportFileName,
  exportFrameLayout,
} from './exportSettings.js'

export function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new ExportError('The PNG image could not be created. Please try again.'))
      }, 'image/png')
    } catch {
      reject(new ExportError('The PNG image could not be created. Please try again.'))
    }
  })
}

/** Captures the live visible collage without starting any video or audio clock. */
export async function exportCollagePng({
  workspace,
  background,
  items = [],
  quality = DEFAULT_EXPORT_QUALITY,
  frame = DEFAULT_EXPORT_FRAME,
  signal,
}) {
  if (!workspace) throw new ExportError('The collage workspace is not available.')
  const { width: workspaceWidth, height: workspaceHeight } =
    workspace.getBoundingClientRect()
  if (!(workspaceWidth > 0) || !(workspaceHeight > 0)) {
    throw new ExportError('The collage workspace has no visible size.')
  }

  const canvas = document.createElement('canvas')
  const size = exportFrameLayout(workspaceWidth, workspaceHeight, frame, quality)
  let backgroundImage = null
  try {
    if (signal?.aborted) throw cancelledError()
    backgroundImage = background
      ? await abortable(loadImage(background.url), signal)
      : null
    const tiles = liveTiles(items, workspace, {
      width: workspaceWidth,
      height: workspaceHeight,
    })
    canvas.width = size.width
    canvas.height = size.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new ExportError('The PNG drawing surface is not available.')
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    drawExportFrame(ctx, {
      size,
      workspaceWidth,
      workspaceHeight,
      backgroundImage,
      drawContent: () => tiles.forEach((tile) => drawTile(ctx, tile)),
    })
    const blob = await abortable(canvasToPngBlob(canvas), signal)
    if (signal?.aborted) throw cancelledError()
    const fileName = exportFileName('png')
    downloadBlob(blob, fileName)
    return {
      fileName,
      mimeType: 'image/png',
      width: size.width,
      height: size.height,
      visibleItems: items.length,
    }
  } finally {
    if (backgroundImage) releaseMedia(backgroundImage)
    canvas.width = 0
    canvas.height = 0
  }
}
