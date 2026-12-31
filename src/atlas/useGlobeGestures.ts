import { useEffect, useRef, useState } from 'react'
import type { Dispatch, PointerEvent, SetStateAction } from 'react'
import { zoomAt, type Point, type View } from './map'

type Contact = PointerEvent<HTMLDivElement>
type Pinch = { center: Point; distance: number; base: View }

function localPoint(element: HTMLElement, event: { clientX: number; clientY: number }): Point {
  const rect = element.getBoundingClientRect()
  return [event.clientX - rect.left, event.clientY - rect.top]
}

function measure(points: Map<number, Point>) {
  const [[x1, y1], [x2, y2]] = points.values()
  const center: Point = [(x1 + x2) / 2, (y1 + y2) / 2]
  return { center, distance: Math.hypot(x2 - x1, y2 - y1) }
}

export function useGlobeGestures(size: number, view: View, update: Dispatch<SetStateAction<View>>, interrupt: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const pointers = useRef(new Map<number, Point>())
  const pinch = useRef<Pinch | null>(null)
  const [turned, turn] = useState(false)

  function onPointerDown(e: Contact) {
    const points = pointers.current
    if (e.button !== 0 || points.size >= 2 || (points.size && e.pointerType !== 'touch')) return
    interrupt()
    points.set(e.pointerId, localPoint(e.currentTarget, e))
    if (points.size === 2) {
      for (const id of points.keys()) e.currentTarget.setPointerCapture(id)
      pinch.current = { ...measure(points), base: view }
      turn(true)
    }
  }

  function onPointerMove(e: Contact) {
    const points = pointers.current
    const previous = points.get(e.pointerId)
    if (!previous) return
    const point = localPoint(e.currentTarget, e)
    const start = pinch.current
    if (start) {
      points.set(e.pointerId, point)
      const { center, distance } = measure(points)
      update(zoomAt(start.base, size, distance / Math.max(1, start.distance), start.center, center))
      return
    }
    const dx = point[0] - previous[0]
    const dy = point[1] - previous[1]
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
      if (Math.hypot(dx, dy) < 5) return
      e.currentTarget.setPointerCapture(e.pointerId)
      turn(true)
    }
    points.set(e.pointerId, point)
    update(v => {
      const sensitivity = 150 / (size * v.zoom)
      return { ...v, lon: v.lon - dx * sensitivity, lat: Math.max(-89, Math.min(89, v.lat + dy * sensitivity)) }
    })
  }

  function end(e: Contact) {
    if (pointers.current.delete(e.pointerId)) pinch.current = null
  }

  useEffect(() => {
    const globe = ref.current!
    function magnify(event: MouseEvent, factor: number) {
      interrupt()
      const point = localPoint(globe, event)
      turn(true)
      update(v => zoomAt(v, size, factor, point))
    }
    function wheel(e: WheelEvent) {
      if (!e.ctrlKey) return
      e.preventDefault()
      const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? size : 1)
      magnify(e, Math.exp(-pixels / 100))
    }

    // Safari sends cumulative gesture scales for trackpad pinches.
    let scale = 1
    function gesture(e: Event) {
      e.preventDefault()
      if (pointers.current.size) return
      const event = e as MouseEvent & { scale: number }
      if (e.type === 'gesturechange') magnify(event, event.scale / scale)
      scale = event.scale
    }

    globe.addEventListener('wheel', wheel, { passive: false })
    globe.addEventListener('gesturestart', gesture, { passive: false })
    globe.addEventListener('gesturechange', gesture, { passive: false })
    return () => {
      globe.removeEventListener('wheel', wheel)
      globe.removeEventListener('gesturestart', gesture)
      globe.removeEventListener('gesturechange', gesture)
    }
  }, [size, update, interrupt])

  return {
    turned, pointers,
    bindings: {
      ref, onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end,
      onPointerLeave: (e: Contact) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) end(e) },
      onLostPointerCapture: (e: Contact) => { if (e.target === e.currentTarget) end(e) },
    },
  }
}
