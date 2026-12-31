import { useEffect, useState } from 'react'
import { firstGuides, type Listing, type Scene } from './index'
import { loadPages } from './web.generated/pages'

const guides = new Map(firstGuides.map(s => [s.id, s]))
const pending = new Map<number, Promise<void>>()

function load(page: number) {
  let request = pending.get(page)
  if (!request) {
    request = loadPages[page]().then(module => {
      for (const guide of module.default as Scene[]) guides.set(guide.id, guide)
    }).finally(() => pending.delete(page))
    pending.set(page, request)
  }
  return request
}

export async function readGuide(scene: Listing) {
  if (!guides.has(scene.id) && scene.page !== undefined) await load(scene.page)
  const guide = guides.get(scene.id)
  if (!guide) throw new Error('Guide unavailable')
  return guide
}

export function warmGuide(scene: Listing) {
  if (scene.page !== undefined && !guides.has(scene.id)) void load(scene.page).catch(() => {})
}

export function useGuide(scene?: Listing) {
  const [failed, setFailed] = useState<string>()
  const [, refresh] = useState(0)
  const guide = scene && guides.get(scene.id)
  useEffect(() => {
    if (!scene || guide || scene.page === undefined) return
    let active = true
    setFailed(undefined)
    load(scene.page).then(() => {
      if (!active) return
      if (guides.has(scene.id)) refresh(n => n + 1)
      else setFailed(scene.id)
    }, () => { if (active) setFailed(scene.id) })
    return () => { active = false }
  }, [scene, guide])
  return { guide, failed: !!scene && failed === scene.id && !guide }
}
