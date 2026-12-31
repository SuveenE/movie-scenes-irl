import { useCallback, useEffect, useRef, useState } from 'react'
import { CircleCheck, X } from 'lucide-react'
import type { Scene } from '../catalog'
import { Cues } from './Cues'
import { exportShot } from './crop'
import { useCamera } from './useCamera'
import './capture.css'

export type CaptureMode = 'camera' | 'phone'
type Props = {
  scene: Scene
  mode: CaptureMode
  frame: HTMLCanvasElement
  label: string
  completed: boolean
  toggleDone: () => void
  onClose: () => void
}

export default function Capture({ scene, mode, frame, label, completed, toggleDone, onClose }: Props) {
  const phone = mode === 'phone'
  const { film, recreation, caution } = scene
  const modal = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<'idle' | 'starting' | 'live' | 'processing'>('idle')
  const [photo, setPhoto] = useState<Blob>()
  const [preview, show] = useState('')
  const [message, setMessage] = useState('')
  const [opacity, fade] = useState(40)
  const ratio = frame.width / frame.height
  const copyFrame = useCallback((canvas: HTMLCanvasElement | null) => {
    canvas?.getContext('2d')?.drawImage(frame, 0, 0)
  }, [frame])
  const reset = useCallback((reason: string) => {
    setMessage(reason)
    setStatus('idle')
  }, [])
  const video = useCamera(status === 'starting' || status === 'live', reset)

  useEffect(() => {
    const element = modal.current!
    const trigger = document.activeElement
    element.showModal()
    return () => {
      element.close()
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true })
    }
  }, [])
  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    show(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  function start() {
    setPhoto(undefined)
    show('')
    setMessage('')
    setStatus('starting')
  }

  async function takePhoto() {
    setStatus('processing')
    try {
      setPhoto(await exportShot(video.current!, ratio))
      setStatus('idle')
    } catch {
      reset('Could not capture this view. Try again.')
    }
  }

  return <dialog ref={modal} className="capture" data-mode={mode} aria-labelledby="capture-title"
    onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="capture-panel">
      <header className="capture-header">
        <div><h2 id="capture-title">{preview ? 'Your shot' : phone ? 'Pass the phone' : 'Match the shot'}</h2><p>{film}</p></div>
        <button className="capture-close" aria-label="Close camera" onClick={onClose}><X /></button>
      </header>
      <div className="capture-stage">
        <div className="capture-layer" style={{ aspectRatio: ratio, width: 'min(100%, 720px, calc(' + ratio + ' * var(--frame-height)))' }}>
          {preview ? <img src={preview} alt="Your shot" /> : <>
            <video muted playsInline ref={video} onPlaying={() => setStatus(s => s === 'starting' ? 'live' : s)} />
            <canvas ref={copyFrame} className="capture-film" width={frame.width} height={frame.height}
              aria-label={label + ' for ' + film} style={{ opacity: status === 'live' ? opacity / 100 : 1 }} />
          </>}
        </div>
      </div>
      <div className="capture-tools">
        {status === 'live' && <label className="capture-fade">Guide opacity
          <input type="range" value={opacity} onChange={e => fade(Number(e.target.value))} />
          <output>{opacity}%</output>
        </label>}
        {phone && <div hidden={!!preview}><Cues scene={scene} /></div>}
        {!preview && (phone || caution || recreation?.rules) && <p className="capture-safety">
          {caution ?? 'Keep entrances clear and leave space for other visitors.'}{' '}
          {recreation?.rules && <a href={recreation.rules} target="_blank" rel="noreferrer">Venue rules ↗</a>}
        </p>}
        <p role="status">{message || (status === 'starting' ? 'Waiting for the camera…' : status === 'processing' ? 'Preparing your shot…' : '')}</p>
        <div className="capture-actions">
          {preview ? <>
            <a className="capture-primary" href={preview} download="movie-scenes-irl.jpg">Save photo</a>
            <button onClick={start}>Retake</button>
            <button aria-pressed={completed} onClick={toggleDone}>
              <CircleCheck />{completed ? 'Recreated' : 'Mark as recreated'}
            </button>
          </> : status === 'idle' ? <button className="capture-primary" onClick={start}>Use my camera</button> :
            status !== 'processing' && <>
              {status === 'live' && <button className="capture-primary" onClick={takePhoto}>Take photo</button>}
              <button onClick={() => reset('')}>Cancel</button>
            </>}
        </div>
        <p className="capture-info">Your photo stays on this device. The download contains only your shot.</p>
      </div>
    </div>
  </dialog>
}
