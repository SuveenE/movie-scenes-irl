import data from './web.generated/index.json'
import type { Listing, Scene } from './schema'
import { createSearch } from './search'

export const ambiguousCities = new Set<string>(data.ambiguousCities)
export const scenes = data.listings as Listing[]
export const firstGuides = data.initial as Scene[]
export type { Listing, Scene }
export { seriesName, normalize } from './search'

let engine: ReturnType<typeof createSearch> | undefined
function searchEngine() {
  return engine ??= createSearch(scenes)
}
export const search = (items: Listing[], text: string) => text.trim() ? searchEngine().search(items, text) : items
export const destination = (text: string) => text.trim() ? searchEngine().destination(text) : undefined
