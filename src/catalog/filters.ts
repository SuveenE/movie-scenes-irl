import type { Scene } from './schema'

export const chartLimits = [200, 220, 250] as const

export type Filters = {
  query: string
  framesOnly: boolean
  ease: number[] | 'easy'
  angle: NonNullable<Scene['angle']>[]
  decade: number[]
  imdb: typeof chartLimits[number] | undefined
}

export function filterScenes(matches: Scene[], filters: Filters, imdbRank: (id?: string) => number | undefined) {
  const { framesOnly, ease, angle, decade, imdb } = filters
  const rank = (s: Scene) => imdbRank(s.imdb) ?? Infinity
  const results = matches.filter(s => {
    if (framesOnly && !s.frame && s.still?.kind !== 'frame') return false
    if (angle.length && (!s.angle || !angle.includes(s.angle))) return false
    if (decade.length && !decade.includes(s.year - s.year % 10)) return false
    if (imdb && rank(s) > imdb) return false
    if (ease === 'easy') return (s.ease ?? 0) >= 4 && !s.filesOnly && !s.withheld?.length
    return !ease.length || (s.ease && ease.includes(s.ease))
  })
  return imdb ? results.sort((a, b) => rank(a) - rank(b)) : results
}
