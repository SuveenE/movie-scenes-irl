import { useEffect, useRef } from 'react'

type Props = {
  src: string
  alt: string
  onReady: (canvas: HTMLCanvasElement) => void
  onFail: () => void
}

export default function FilmReference({ src, alt, onReady, onFail }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const image = new Image()
    image.onload = () => {
      const context = canvas.getContext('2d')
      if (!context || !image.naturalWidth || !image.naturalHeight) return onFail()
      canvas.width = Math.min(image.naturalWidth, 720)
      canvas.height = Math.max(1, Math.round(canvas.width * image.naturalHeight / image.naturalWidth))
      context.imageSmoothingQuality = 'high'
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      onReady(canvas)
    }
    image.onerror = onFail
    image.src = src
    return () => { image.onload = image.onerror = null }
  }, [src, onReady, onFail])
  return <canvas ref={ref} className="on-screen" role="img" aria-label={alt} />
}
