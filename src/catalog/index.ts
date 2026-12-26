import data from './generated.json'
import type { Scene } from './schema'
import { createSearch } from './search'

export const scenes = data as Scene[]
export type { Scene }
export { seriesName, normalize } from './search'
export const { destination, search } = createSearch(scenes)
