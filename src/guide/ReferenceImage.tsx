import { useEffect, useRef } from 'react'
import { centerCrop } from '../capture/crop'

type Props = {
  src: string
  alt: string
  screenRatio?: number
  screenPosition?: 'top' | 'bottom'
  half?: boolean
  className?: string
  maxWidth?: 360 | 720
  onReady?: (canvas: HTMLCanvasElement) => void
  onFail: () => void
}

export default function ReferenceImage({
  src, alt, screenRatio, screenPosition, half, className = 'on-screen',
  maxWidth = 720, onReady, onFail,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    delete canvas.dataset.ready
    const image = new Image()
    image.onload = () => {
      const context = canvas.getContext('2d')
      if (!context || !image.naturalWidth || !image.naturalHeight) return onFail()
      const { naturalWidth: width, naturalHeight: height } = image
      if (half && (!screenRatio || Math.abs(width / screenRatio - height / 2) > 2)) return onFail()
      const crop = half ? { x: 0, y: 0, width, height: Math.floor(height / 2) }
        : screenRatio ? centerCrop(width, height, screenRatio) : { x: 0, y: 0, width, height }
      const y = screenPosition === 'bottom' ? height - crop.height : screenPosition === 'top' ? 0 : crop.y
      canvas.width = Math.min(Math.round(crop.width), maxWidth)
      canvas.height = Math.max(1, Math.round(canvas.width * crop.height / crop.width))
      context.imageSmoothingQuality = 'high'
      context.drawImage(image, crop.x, y, crop.width, crop.height, 0, 0, canvas.width, canvas.height)
      canvas.dataset.ready = 'true'
      onReady?.(canvas)
    }
    image.onerror = onFail
    image.decoding = 'async'
    image.src = src
    return () => { image.onload = image.onerror = null }
  }, [src, screenRatio, screenPosition, half, maxWidth, onReady, onFail])
  return <canvas ref={ref} className={className} role={alt ? 'img' : 'presentation'} aria-label={alt || undefined} />
}
