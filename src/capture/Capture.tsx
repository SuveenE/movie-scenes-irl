import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { exportShot } from './crop'
import { useCamera } from './useCamera'
import './capture.css'

type Props = { film: string; frame: HTMLCanvasElement; label: string; onClose: () => void }

export default function Capture({ film, frame, label, onClose }: Props) {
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
    element.showModal()
    return () => element.close()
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

  return <dialog ref={modal} className="capture" aria-labelledby="capture-title"
    onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="capture-panel">
      <header className="capture-header">
        <div><h2 id="capture-title">Match the shot</h2><p>{film}</p></div>
        <button className="capture-close" aria-label="Close camera" onClick={onClose}><X /></button>
      </header>
      <div className="capture-stage">
        <div className="capture-layer" style={{ aspectRatio: ratio, width: 'min(100%, 720px, ' + ratio * 50 + 'dvh)' }}>
          {preview ? <img src={preview} alt="Your shot" /> : <>
            <video muted playsInline ref={video} onPlaying={() => setStatus(s => s === 'starting' ? 'live' : s)} />
            <canvas ref={copyFrame} className="capture-film" width={frame.width} height={frame.height}
              aria-label={label + ' for ' + film} style={{ opacity: status === 'live' ? opacity / 100 : 1 }} />
          </>}
        </div>
      </div>
      {status === 'live' && <label className="capture-fade">Guide opacity
        <input type="range" value={opacity} onChange={e => fade(Number(e.target.value))} />
        <output>{opacity}%</output>
      </label>}
      <p role="status">{message || (status === 'starting' ? 'Waiting for the camera…' : status === 'processing' ? 'Saving your shot…' : '')}</p>
      <div className="capture-actions">
        {preview ? <>
          <a className="capture-primary" href={preview} download="movie-scenes-irl.jpg">Save photo</a>
          <button onClick={start}>Retake</button>
        </> : status === 'idle' ? <button className="capture-primary" onClick={start}>Use my camera</button> :
          status !== 'processing' && <>
            {status === 'live' && <button className="capture-primary" onClick={takePhoto}>Take photo</button>}
            <button onClick={() => reset('')}>Cancel</button>
          </>}
      </div>
      <p className="capture-info">Your photo stays on this device. The download contains only your shot.</p>
    </div>
  </dialog>
}
