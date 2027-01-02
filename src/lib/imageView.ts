export type Location = { x: number; y: number }
export type ImageView = Location & { zoom: number }
export type Bounds = { width: number; height: number; imageWidth: number; imageHeight: number }
export const fitted: ImageView = { zoom: 1, x: 0, y: 0 }

// Coordinates are relative to the centre of the viewer. Keep small dimensions
// centred and stop panning when either edge of the enlarged image is reached.
export function transformImage(view: ImageView, bounds: Bounds, zoom: number, from: Location, to = from): ImageView {
  const scale = Math.min(5, Math.max(1, zoom))
  if (scale === 1) return fitted
  const axis = (offset: number, start: number, end: number, image: number, viewport: number) => {
    const limit = (image * scale - viewport) / 2
    if (limit <= 0) return 0
    const position = end + (offset - start) * scale / view.zoom
    return Math.max(-limit, Math.min(limit, position))
  }
  return {
    zoom: scale,
    x: axis(view.x, from.x, to.x, bounds.imageWidth, bounds.width),
    y: axis(view.y, from.y, to.y, bounds.imageHeight, bounds.height),
  }
}
