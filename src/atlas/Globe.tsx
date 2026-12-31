import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Crosshair, Minus, Plus, X } from 'lucide-react'
import { search } from '../catalog'
import { location, region } from './discovery'
import type { Listing } from '../catalog'
import { centered, cluster, globeProjection, renderMap, zoomAt } from './map'
import type { Pin, View } from './map'
import { useGlobeGestures } from './useGlobeGestures'
import './globe.css'

interface Props {
  scenes: Listing[]
  selected: Listing
  choose: (scene: Listing) => void
}

function describePin(items: Listing[]) {
  const first = items[0]
  if (items.length === 1) return { title: location(first), detail: first.film }
  const cities = [...new Set(items.map(region))]
  const names = cities.length <= 3 ? cities : [...new Set(items.map(s => s.country))]
  const places = names.slice(0, 8).join(cities.length <= 3 ? '\n' : ' · ') + (names.length > 8 ? ' +' + (names.length - 8) + ' more' : '')
  return { title: places, detail: items.length + ' scenes' }
}

function PinTip({ pin, size }: { pin: Pin; size: number }) {
  const { title, detail } = describePin(pin.items)
  const edge = Math.min(128, size / 2)
  const left = Math.max(edge, Math.min(pin.x, size - edge))
  const side = pin.y < size / 2 ? { top: pin.y + 22 } : { bottom: size - pin.y + 22 }
  return <div role="tooltip" className="pin-tip" style={{ left, ...side }}>
    <strong>{title}</strong>
    <span>{detail}</span>
  </div>
}

export default function Globe({ scenes, selected, choose }: Props) {
  const surface = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState(0)
  const [view, update] = useState(() => centered(selected))
  const flight = useRef<{ frame: number; target: View } | null>(null)
  const stop = useCallback(() => {
    if (flight.current) cancelAnimationFrame(flight.current.frame)
    flight.current = null
  }, [])
  const { turned, pointers, bindings } = useGlobeGestures(size, view, update, stop)
  const [hover, setHover] = useState<Pin | null>(null)
  const [group, show] = useState<Pin | null>(null)
  const picker = useRef<HTMLDialogElement>(null)
  const [filter, setFilter] = useState('')
  const listed = group ? search(group.items, filter) : []
  const project = useMemo(() => globeProjection(size, view), [view, size])
  const places = useMemo(() => [selected, ...scenes.filter(s => s.id !== selected.id)], [scenes, selected])
  const pins = useMemo(() => size ? cluster(places, size, view, project) : [], [places, size, view, project])

  useLayoutEffect(() => {
    const canvas = surface.current!
    const resize = () => setSize(canvas.clientWidth)
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (size && surface.current) renderMap(surface.current, size, project)
  }, [size, project])
  function move(target: View) {
    stop()
    const delta = view.lon - target.lon
    const lon = delta - 360 * Math.round(delta / 360)
    const lat = view.lat - target.lat
    const distance = Math.hypot(lon, lat) * target.zoom
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || (distance < .01 && target.zoom === view.zoom)) {
      update(target)
      return
    }
    // For distant scenes, settle into the destination instead of spinning through an entire hemisphere.
    const travel = distance > 42 ? 12 / distance : 1
    const start = performance.now()
    const step = (now: number) => {
      const remaining = Math.max(0, 1 - Math.max(0, now - start) / 200) ** 3
      if (!remaining) {
        flight.current = null
        update(target)
        return
      }
      update({
        lon: target.lon + remaining * lon * travel,
        lat: target.lat + remaining * lat * travel,
        zoom: target.zoom + remaining * (view.zoom - target.zoom),
      })
      flight.current = { frame: requestAnimationFrame(step), target }
    }
    if (travel < 1) step(start)
    else flight.current = { frame: requestAnimationFrame(step), target }
  }
  useLayoutEffect(() => stop, [stop])
  const previous = useRef({ id: selected.id, time: -Infinity })
  useLayoutEffect(() => {
    if (previous.current.id === selected.id) return
    const target = centered(selected, flight.current?.target.zoom ?? view.zoom)
    const time = performance.now()
    // Keep up with held arrow keys without restarting an animation on every repeat.
    if (time - previous.current.time < 100) {
      stop()
      update(target)
    } else move(target)
    previous.current = { id: selected.id, time }
  }, [selected.id])
  useEffect(() => {
    if (group) {
      picker.current?.showModal()
      picker.current?.scrollTo(0, 0)
    }
  }, [group])

  const tip = !group && hover && pins.includes(hover) ? hover : null
  useEffect(() => {
    if (!tip) return
    const dismiss = (e: KeyboardEvent) => { if (e.key === 'Escape') setHover(null) }
    window.addEventListener('keydown', dismiss)
    return () => window.removeEventListener('keydown', dismiss)
  }, [tip])

  const spin = (angle: number) => {
    const base = flight.current?.target ?? view
    move({ ...base, lon: base.lon + angle / base.zoom })
  }
  const zoom = (factor: number) => move(zoomAt(flight.current?.target ?? view, size, factor))

  return <div className="atlas-map">
    <div className="globe" {...bindings} onPointerDownCapture={() => setHover(null)}>
      {!turned && <div aria-hidden="true" className="turn-note">Drag to spin
        <svg width="64" height="40" viewBox="0 0 64 40" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round">
          <path d="M5 36Q12 10 49 10 M43 4 Q49 9 55 10 L46 16" />
        </svg>
      </div>}
      <canvas ref={surface} aria-label="World map. Drag to turn, pinch to zoom or use the controls below." />
      {pins.map(pin => {
        const scene = pin.items[0]
        const active = scene.id === selected.id
        const count = pin.items.length
        const { title, detail } = describePin(pin.items)
        return <button key={scene.id} className={`map-pin${active ? ' selected' : ''}`}
          aria-label={title + ', ' + detail} style={{ left: pin.x, top: pin.y }}
          onPointerEnter={e => { if (e.pointerType !== 'touch' && !pointers.current.size) setHover(pin) }}
          onPointerLeave={() => setHover(null)}
          onFocus={() => { stop(); if (!pointers.current.size) setHover(pin) }}
          onBlur={() => setHover(null)}
          onClick={() => count > 1 ? show(pin) : choose(scene)}>
          <span className={count > 1 ? 'pin-count' : 'pin-dot'}>{count > 1 ? count : null}</span>
          {active && !tip && pin.y > 52 && scene.city.length < (size < 400 ? 14 : 22) && <span className={pin.x > size / 2 ? 'callout flipped' : 'callout'}>{scene.city}</span>}
        </button>
      })}
      {tip && <PinTip pin={tip} size={size} />}
    </div>
    <div className="map-controls">
      <button aria-label="Rotate west" onClick={() => spin(-30)}><ArrowLeft /></button>
      <button aria-label="Zoom out" disabled={view.zoom === 1} onClick={() => zoom(.5)}><Minus /></button>
      <button aria-label="Recenter on selected scene" title="Recenter" onClick={() => move(centered(selected))}><Crosshair /></button>
      <button aria-label="Zoom in" disabled={view.zoom === 8} onClick={() => zoom(2)}><Plus /></button>
      <button aria-label="Rotate east" onClick={() => spin(30)}><ArrowRight /></button>
    </div>
    <dialog className="sheet" ref={picker} onClose={() => { show(null); setFilter('') }} aria-label="Choose a scene">
      <div className="sheet-tools">
        <div className="sheet-heading"><h2>Scenes in this area</h2><button aria-label="Close" onClick={() => picker.current?.close()}><X /></button></div>
        {group && group.items.length > 4 && <div className="finder">
          <input aria-label="Filter this area" placeholder="Search films or places" value={filter} onChange={e => setFilter(e.target.value)} />
          <output aria-label="Matching scenes">{listed.length} / {group.items.length}</output>
        </div>}
      </div>
      {group && listed.length === 0 && <p>No matches. <button onClick={() => setFilter('')}>Clear filter</button></p>}
      {listed.map(item => <button className="pick-row" key={item.id} onClick={() => {
        picker.current?.close()
        choose(item)
      }}>
        <strong>{item.film} <small>{item.year}</small></strong><span>{location(item)}</span>
      </button>)}
    </dialog>
  </div>
}
