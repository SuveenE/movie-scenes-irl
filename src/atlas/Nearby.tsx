import { useEffect, useRef, useState } from 'react'
import { geoDistance } from 'd3-geo'
import { scenes } from '../catalog'

export type Distances = Map<string, number>

// Back can restore the last distance list without putting a user's position in history or storage.
let previous: Distances | undefined

export function useNearby() {
  const [distances, setDistances] = useState<Distances | undefined>(() =>
    history.state?.atlasResult?.nearby ? previous : undefined)
  const [radius, setRadius] = useState<number>(() => distances ? history.state.atlasResult.radius : 5)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const request = useRef(0)
  useEffect(() => () => { request.current++ }, [])

  function toggle() {
    const id = ++request.current
    setError('')
    previous = undefined
    if (pending || distances) {
      setPending(false)
      setDistances(undefined)
      return
    }
    const fail = (reason?: GeolocationPositionError) => {
      if (id !== request.current) return
      setPending(false)
      setError(reason?.code === 1
        ? 'Location access is off. Search a city or allow location in your browser and try again.'
        : 'Couldn’t locate you. Search a city or try again.')
    }
    if (!navigator.geolocation) return fail()
    setPending(true)
    navigator.geolocation.getCurrentPosition(({coords}) => {
      if (id !== request.current) return
      const here: [number, number] = [coords.longitude, coords.latitude]
      previous = new Map(scenes.map(s => [s.id, 6371 * geoDistance(here, [s.lon, s.lat])]))
      setDistances(previous)
      setPending(false)
    }, fail, {timeout: 10000, maximumAge: 60000})
  }
  return {distances, radius, setRadius, pending, error, toggle}
}

export function Nearby({ distances, radius, setRadius, pending, error }: ReturnType<typeof useNearby>) {
  if (!distances) return pending || error
    ? <p className="nearby-note" role="status">{error || 'Finding your position on this device…'}</p>
    : null
  return <div className="radius">
    <div role="group" aria-label="Search radius">
      Within {[1, 5, 25, 100].map(km => <button key={km} aria-pressed={radius === km} onClick={() => setRadius(km)}>{km} km</button>)}
    </div>
    <span>Straight-line distances. Your position stays on this device.</span>
  </div>
}
