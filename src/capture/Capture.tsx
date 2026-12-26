import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { exportShot, importShot } from './crop'
import { useCamera } from './useCamera'
import './capture.css'

type Props = {
  film: string
  frame?: HTMLCanvasElement
  label: string
  allowCamera?: boolean
  onClose: () => void
}

type Take =
  | { kind: 'idle' }
  | { kind: 'camera'; ready: boolean }
  | { kind: 'processing' }
  | { kind: 'review'; photo: Blob; fromCamera: boolean }

function usePhotoURL(photo?: Blob) {
  const [preview, setPreview] = useState<{ photo: Blob; url: string }>()
  useEffect(() => {
    if (!photo) return setPreview(undefined)
    const url = URL.createObjectURL(photo)
    setPreview({ photo, url })
    return () => URL.revokeObjectURL(url)
  }, [photo])
  return preview?.photo === photo ? preview?.url : undefined
}

const accepted = 'image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif'

export default function Capture({ film, frame, label, allowCamera = true, onClose }: Props) {
  const modal = useRef<HTMLDialogElement>(null)
  const pickFrame = useRef<HTMLInputElement>(null)
  const pickPhoto = useRef<HTMLInputElement>(null)
  const [reference, setReference] = useState<File>()
  const [personalRatio, setRatio] = useState(0)
  const ratio = !reference && frame ? frame.width / frame.height : personalRatio
  const copyFrame = useCallback((canvas: HTMLCanvasElement | null) => {
    if (canvas && frame) canvas.getContext('2d')?.drawImage(frame, 0, 0)
  }, [frame])
  const [message, setMessage] = useState('')
  const [take, setTake] = useState<Take>({ kind: 'idle' })
  const [separate, setSeparate] = useState(false)
  const [opacity, setOpacity] = useState(45)
  const personalURL = usePhotoURL(reference)
  const available = reference ? personalURL : frame
  const referenceLabel = reference ? 'Film frame' : label
  const shotURL = usePhotoURL(take.kind === 'review' ? take.photo : undefined)

  const reset = useCallback((reason: string) => {
    setMessage(reason)
    setTake({ kind: 'idle' })
    setSeparate(false)
    setOpacity(45)
  }, [])
  const video = useCamera(take.kind === 'camera', reset)

  useEffect(() => {
    const element = modal.current!
    element.showModal()
    return () => element.close()
  }, [])

  function startCamera() {
    setMessage('')
    setTake({ kind: 'camera', ready: false })
  }

  async function prepareShot(file?: File) {
    setMessage('')
    setTake({ kind: 'processing' })
    try {
      const photo = file ? await importShot(file, ratio) : await exportShot(video.current!, ratio)
      setTake({ kind: 'review', photo, fromCamera: !file })
    } catch {
      reset(file ? 'Could not read that image. Try a JPEG or PNG file.' : 'Could not capture this view. Try again or choose a photo.')
    }
  }

  function choose(event: ChangeEvent<HTMLInputElement>, isReference: boolean) {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    if (file.type && !accepted.split(',').includes(file.type)) {
      setMessage('That file type is unsupported. Try a JPEG or PNG file.')
      return
    }
    if (isReference) {
      reset('')
      setRatio(0)
      setReference(file)
    } else {
      void prepareShot(file)
    }
  }

  const comparing = (take.kind === 'camera' && take.ready) || !!shotURL
  const split = comparing && separate
  const width = ratio ? 'min(100%, ' + ratio * 48 + 'dvh)' : '100%'
  const stageStyle = { aspectRatio: ratio || undefined, width, maxWidth: reference ? undefined : 720 }
  const filmProps = {
    className: 'capture-film',
    style: { opacity: comparing && !split ? opacity / 100 : 1 },
  }
  const alt = referenceLabel + ' for ' + film

  return (
    <dialog
      ref={modal}
      className="capture"
      aria-labelledby="capture-title"
      onCancel={event => { event.preventDefault(); onClose() }}
    >
      <div className="capture-panel">
        <header className="capture-header">
          <div>
            <h2 id="capture-title">Match the shot</h2>
            <p>{film}{available ? ' · ' + referenceLabel : ''}</p>
          </div>
          <button className="capture-close" aria-label="Close comparison" onClick={onClose}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m5 5 14 14M5 19 19 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </button>
        </header>

        <input hidden ref={pickFrame} type="file" accept={accepted} aria-label="Reference image" onChange={e => choose(e, true)} />
        <input hidden ref={pickPhoto} type="file" accept={accepted} aria-label="Your photo" onChange={e => choose(e, false)} />

        {!available && (
          <div className="capture-empty">
            <svg width="52" height="36" viewBox="0 0 52 36" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M1 11V1h11m28 0h11v10m0 14v10H40m-28 0H1V25" />
              <path d="M9 26V9h34v17zm0 0 11-11 7 7 4-4 9 8" />
              <circle cx="35" cy="14" r="2" />
            </svg>
            <h3>Start with a film frame</h3>
            <p>Choose a still you have permission to use. Then line it up with {allowCamera ? 'your camera or a photo' : 'a photo'}.</p>
          </div>
        )}

        {available && (
          <div className={'capture-stage' + (split ? ' capture-split' : '')}>
            <div className="capture-layer" style={stageStyle}>
              {split && <span>{referenceLabel}</span>}
              {available instanceof HTMLCanvasElement ?
                <canvas {...filmProps} role="img" aria-label={alt} ref={copyFrame} width={available.width} height={available.height} /> :
                <img {...filmProps} alt={alt} src={available}
                onLoad={({ currentTarget: image }) => setRatio(image.naturalWidth / image.naturalHeight)}
                onError={() => {
                  setRatio(0)
                  reset('Could not open this reference. Choose a different image.')
                }}
              />}
            </div>
            <div className="capture-layer capture-source" style={stageStyle}>
              {split && <span>{shotURL ? 'Your photo' : 'Camera'}</span>}
              {take.kind === 'camera' && (
                <video
                  ref={video}
                  aria-label="Live camera"
                  muted
                  playsInline
                  onPlaying={({ currentTarget: player }) => {
                    if (player.videoWidth && player.videoHeight) {
                      setTake(value => value.kind === 'camera' ? { kind: 'camera', ready: true } : value)
                    }
                  }}
                />
              )}
              {shotURL && <img alt="Your cropped photo" src={shotURL} />}
            </div>
          </div>
        )}

        {comparing && (
          <div className="capture-compare">
            <div className="capture-toggle" aria-label="Comparison mode" role="group">
              <button aria-pressed={!separate} onClick={() => setSeparate(false)}>Overlay</button>
              <button aria-pressed={separate} onClick={() => setSeparate(true)}>Separate views</button>
            </div>
            {!separate && (
              <div className="capture-fade">
                <button onClick={() => setOpacity(0)}>Your view</button>
                <input type="range" aria-label="Reference opacity" min={0} max={100} value={opacity}
                  aria-valuetext={opacity + '%'} onChange={e => setOpacity(Number(e.target.value))} />
                <button onClick={() => setOpacity(100)}>Film <output>{opacity}%</output></button>
              </div>
            )}
          </div>
        )}

        <p role="status">{message || (take.kind === 'camera' && !take.ready
          ? 'Waiting for the camera…'
          : take.kind === 'processing' ? 'Preparing your photo…' : '')}</p>

        <div className="capture-actions">
          {take.kind === 'idle' && (
            <>
              {ratio > 0 && allowCamera && <button className="capture-primary" onClick={startCamera}>Use my camera</button>}
              {ratio > 0 && <button className={allowCamera ? '' : 'capture-primary'} onClick={() => pickPhoto.current?.click()}>Choose photo</button>}
              <button className={ratio ? '' : 'capture-primary'} onClick={() => pickFrame.current?.click()}>
                {ratio ? 'Change frame' : 'Choose film frame'}
              </button>
            </>
          )}
          {take.kind === 'camera' && (
            <>
              {take.ready && <button className="capture-primary" onClick={() => prepareShot()}>Take photo</button>}
              <button onClick={() => reset('')}>Cancel</button>
            </>
          )}
          {take.kind === 'review' && shotURL && (
            <>
              <a className="capture-primary" href={shotURL} download="movie-scenes-irl.jpg">Save photo</a>
              {take.fromCamera && <button onClick={startCamera}>Retake</button>}
              <button onClick={() => pickPhoto.current?.click()}>Another photo</button>
              <button onClick={() => reset('')}>Start over</button>
            </>
          )}
        </div>
        <p className="capture-info">
          Photos stay on this device. Saving keeps only your cropped photo.
          {shotURL && <> <a href={shotURL} target="_blank" rel="noopener noreferrer">Open full size</a></>}
        </p>
      </div>
    </dialog>
  )
}
