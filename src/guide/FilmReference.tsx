import { useEffect, useRef } from 'react'
import { centerCrop } from '../capture/crop'

type Props = {
  src: string
  alt: string
  screenRatio?: number
  screenPosition?: 'top'
  maxWidth?: 360 | 720
  onReady: (canvas: HTMLCanvasElement) => void
  onFail: () => void
}

export default function FilmReference({ src, alt, screenRatio, screenPosition, maxWidth = 720, onReady, onFail }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const image = new Image()
    image.onload = () => {
      const context = canvas.getContext('2d')
      if (!context || !image.naturalWidth || !image.naturalHeight) return onFail()
      const { naturalWidth: width, naturalHeight: height } = image
      const crop = screenRatio ? centerCrop(width, height, screenRatio) : { x: 0, y: 0, width, height }
      canvas.width = Math.min(Math.round(crop.width), maxWidth)
      canvas.height = Math.max(1, Math.round(canvas.width * crop.height / crop.width))
      context.imageSmoothingQuality = 'high'
      context.drawImage(image, crop.x, screenPosition === 'top' ? 0 : crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height)
      onReady(canvas)
    }
    image.onerror = onFail
    image.src = src
    return () => { image.onload = image.onerror = null }
  }, [src, screenRatio, screenPosition, maxWidth, onReady, onFail])
  return <canvas ref={ref} className="on-screen" role="img" aria-label={alt} />
}
