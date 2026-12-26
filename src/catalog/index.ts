import data from './generated.json'
import type { Scene } from './schema'

export const scenes = data as Scene[]
export type { Scene }

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export function search(collection: Scene[], text: string) {
  const words = normalize(text).split(' ')
  return collection.filter(s => {
    const haystack = normalize([s.film, s.year, s.city, s.place, s.country, s.scene, s.recreation?.title].join(' '))
    return words.every(word => haystack.includes(word))
  })
}
