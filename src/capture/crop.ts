export function centerCrop(width: number, height: number, ratio: number) {
  if (![width, height, ratio].every(value => Number.isFinite(value) && value > 0)) {
    throw new RangeError('Wait for a complete image.')
  }

  const w = Math.min(width, height * ratio)
  const h = Math.min(height, width / ratio)
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h }
}

export function exportShot(source: HTMLVideoElement | HTMLImageElement, ratio: number) {
  const crop = source instanceof HTMLVideoElement
    ? centerCrop(source.videoWidth, source.videoHeight, ratio)
    : centerCrop(source.naturalWidth, source.naturalHeight, ratio)

  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 4096 / Math.max(crop.width, crop.height))
  canvas.width = Math.max(1, Math.round(crop.width * scale))
  canvas.height = Math.max(1, Math.round(crop.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Cannot create an image on this device.')

  context.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height)
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(new Error('Cannot save this photo.')),
    'image/jpeg',
    0.95,
  ))
}

export async function importShot(file: File, ratio: number) {
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
    return await exportShot(image, ratio)
  } finally {
    URL.revokeObjectURL(image.src)
  }
}
