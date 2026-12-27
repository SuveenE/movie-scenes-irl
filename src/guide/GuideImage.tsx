import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Maximize2, X } from 'lucide-react'

export type Picture = HTMLCanvasElement | HTMLImageElement

export function aspect(image: Picture) {
  return image instanceof HTMLImageElement ? image.naturalWidth / image.naturalHeight : image.width / image.height
}

function Enlargement({ image, alt, close }: {
  image: Picture; alt: string; close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const ratio = aspect(image)
  const width = image instanceof HTMLImageElement ? Math.min(image.naturalWidth, 1600, 1600 * ratio) : image.width
  const displayWidth = Math.max(720, width)
  useEffect(() => {
    const dialog = ref.current!
    const canvas = dialog.querySelector('canvas')!
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
    dialog.showModal()
    return () => dialog.close()
  }, [image])
  return <dialog className="guide-zoom" ref={ref} onClose={close} aria-label={alt} onClick={e => {
    if (e.target === e.currentTarget) e.currentTarget.close()
  }}>
    <button className="round" onClick={() => ref.current?.close()} aria-label="Close image"><X /></button>
    <canvas style={{ width: `min(86vw, ${76 * ratio}dvh, ${displayWidth}px)` }}
      width={Math.round(width)} height={Math.round(width / ratio)} aria-label={alt} role="img" />
  </dialog>
}

type Props = {
  children: ReactNode
  image?: Picture
  ratio: number
  label: string
  linked?: boolean
}

export default function GuideImage({ children, image, ratio, label, linked }: Props) {
  const [zoom, setZoom] = useState(false)
  const actual = image ? aspect(image) : ratio
  const size = {
    width: Math.min(1, actual / ratio) * 100 + '%',
    height: Math.min(1, ratio / actual) * 100 + '%',
  }
  return <div className="pair-image" style={{ aspectRatio: ratio }}>
    <div className="picture" style={size}>
      {children}
      {image && !linked && <button className="enlarge" onClick={() => setZoom(true)}
        aria-label={`Enlarge ${label.toLowerCase()}`}><Maximize2 /></button>}
    </div>
    {zoom && image && <Enlargement image={image} alt={label} close={() => setZoom(false)} />}
  </div>
}
