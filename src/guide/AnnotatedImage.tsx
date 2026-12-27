import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Maximize2, X } from 'lucide-react'
import type { CuePoint } from '../catalog/schema'

export type Picture = HTMLCanvasElement | HTMLImageElement

export function aspect(image: Picture) {
  return image instanceof HTMLImageElement ? image.naturalWidth / image.naturalHeight : image.width / image.height
}

function Sketch({ point, ratio }: { point: CuePoint; ratio: number }) {
  const width = 100 * ratio
  const x = point.x * ratio
  const y = point.y
  const scale = Math.min(1, ratio)
  const dx = point.x < 50 ? scale : -scale
  const dy = point.y < 50 ? scale : -scale
  return <svg className="sketch" viewBox={`0 0 ${width} 100`} aria-hidden="true">
    <g transform={`translate(${x} ${y}) scale(${dx} ${dy})`}>
      <path strokeDasharray="3 2" d="M-1 -8 C-12 -8 -12 8 -1 8 C12 9 12 -9 0 -8" />
      <path d="M42 21 Q34 5 12 3 M18 0 L11 3 L16 8" />
    </g>
  </svg>
}

function Enlargement({ image, alt, point, close }: {
  image: Picture; alt: string; point?: CuePoint; close: () => void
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
    <div style={{ width: `min(86vw, ${76 * ratio}dvh, ${displayWidth}px)` }}>
      <canvas width={Math.round(width)} height={Math.round(width / ratio)} aria-label={alt} role="img" />
      {point && <Sketch point={point} ratio={ratio} />}
    </div>
    {point && <p className="pencil">{point.label}</p>}
  </dialog>
}

type Props = {
  children: ReactNode
  image?: Picture
  point?: CuePoint
  ratio: number
  label: string
  linked?: boolean
}

export default function AnnotatedImage({ children, image, point, ratio, label, linked }: Props) {
  const [zoom, setZoom] = useState(false)
  const actual = image ? aspect(image) : ratio
  const size = {
    width: Math.min(1, actual / ratio) * 100 + '%',
    height: Math.min(1, ratio / actual) * 100 + '%',
  }
  return <div className="pair-image" style={{ aspectRatio: ratio }}>
    <div className="picture" style={size}>
      {children}
      {image && point && <Sketch point={point} ratio={actual} />}
      {image && !linked && <button className="enlarge" onClick={() => setZoom(true)}
        aria-label={`Enlarge ${label.toLowerCase()}`}><Maximize2 /></button>}
    </div>
    {zoom && image && <Enlargement image={image} alt={label} point={point} close={() => setZoom(false)} />}
  </div>
}
