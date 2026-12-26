import { useEffect, useState } from 'react'
import { scenes } from '../catalog'

const valid = new Set(scenes.map(s => s.id))

function load(key: string) {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    if (Array.isArray(items)) return new Set<string>(items.filter(id => valid.has(id)))
  } catch { /* Browsing can continue without persistent storage. */ }
  return new Set<string>()
}

export function useCollection(name: 'saved' | 'completed') {
  const key = 'movie-scenes-irl.' + name
  const [items, setItems] = useState(() => load(key))
  const [temporary, warn] = useState(false)
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (!temporary && (event.key === key || event.key === null)) setItems(load(key))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [key, temporary])
  const toggle = (id: string) => {
    const next = new Set(items)
    if (items.has(id)) next.delete(id)
    else next.add(id)
    setItems(next)
    try {
      localStorage.setItem(key, JSON.stringify([...next]))
      warn(false)
    } catch { warn(true) }
  }
  return { items, temporary, toggle }
}
