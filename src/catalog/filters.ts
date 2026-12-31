import type { Listing, Scene } from './schema'

export const chartLimits = [200, 220, 250] as const

export const easeOrders = ['easiest', 'hardest'] as const

export type Filters = {
  query: string
  sort?: typeof easeOrders[number]
  quick?: boolean
  framesOnly: boolean
  ease: number[] | 'easy'
  angle: NonNullable<Scene['angle']>[]
  decade: number[]
  imdb: typeof chartLimits[number] | undefined
}

export function filterScenes<T extends Listing & Pick<Scene, 'frame' | 'still'>>(matches: T[], filters: Filters, imdbRank: (id?: string) => number | undefined) {
  const { framesOnly, ease, angle, decade, imdb } = filters
  const rank = (s: T) => imdbRank(s.imdb) ?? Infinity
  const results = matches.filter(s => {
    if (filters.quick && !s.quick) return false
    if (framesOnly && !(s.hasFrame ?? (s.frame || s.still?.kind === 'frame'))) return false
    if (angle.length && (!s.angle || !angle.includes(s.angle))) return false
    if (decade.length && !decade.includes(s.year - s.year % 10)) return false
    if (imdb && rank(s) > imdb) return false
    if (ease === 'easy') return (s.ease ?? 0) >= 4 && !s.filesOnly && !s.withheld?.length
    return !ease.length || (s.ease && ease.includes(s.ease))
  })
  if (imdb) results.sort((a, b) => rank(a) - rank(b))
  if (filters.sort) {
    const direction = filters.sort === 'easiest' ? -1 : 1
    results.sort((a, b) => {
      if (!a.ease || !b.ease) return Number(!!b.ease) - Number(!!a.ease)
      return direction * (a.ease - b.ease)
    })
  }
  return results
}
