import { useEffect, useRef } from 'react'

export function useCamera(active: boolean, onStop: (message: string) => void) {
  const video = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const player = video.current
    if (!active || !player) return
    let stopped = false
    let stream: MediaStream | undefined

    function stop() {
      stopped = true
      stream?.getTracks().forEach(track => {
        track.removeEventListener('ended', interrupt)
        track.stop()
      })
      if (player && player.srcObject === stream) player.srcObject = null
    }

    function interrupt() {
      if (stopped) return
      stop()
      onStop('Camera stopped. You can reopen it or choose a photo.')
    }

    function handleVisibility() {
      if (document.hidden) interrupt()
    }

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
          onStop('Camera access requires a secure connection and a supported browser. Choose a photo instead.')
          return
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        })
        if (stopped) return stop()
        if (!player || document.hidden) return interrupt()
        stream.getVideoTracks().forEach(track => track.addEventListener('ended', interrupt, { once: true }))
        player.srcObject = stream
        await player.play()
      } catch (error) {
        if (stopped) return
        stop()
        onStop(error instanceof DOMException && error.name === 'NotAllowedError'
          ? 'Camera access was denied. Allow it in browser settings or choose a photo.'
          : 'The camera is unavailable. Close other camera apps or choose a photo.')
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('pagehide', interrupt)
    void start()
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('pagehide', interrupt)
      stop()
    }
  }, [active, onStop])

  return video
}
