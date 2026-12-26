import { imdbRank } from './chart.ts'
import { normalize } from './search.ts'

export type FilmRequest = {
  imdb: string
  film: string
  year: number
  frames?: string
  trailer?: string
  place?: string
  metatake?: string
}

export const github = 'https://github.com/SuveenE/movie-scenes-irl'
export const newScene = github + '/issues/new?template=scene.yml'

export function locationSource(row: FilmRequest) {
  return row.metatake ? 'https://metatake.net/film/locations/' + row.metatake : undefined
}

export function suggestionLink(row: FilmRequest) {
  const film = row.film + ' (' + row.year + ')'
  const evidence = [row.frames ?? row.trailer, locationSource(row)].filter(Boolean).join('\n')
  return newScene + '&' + new URLSearchParams({
    title: '[Scene] ' + film, film, location: row.place ?? '', evidence,
  })
}

export function findRequests(data: FilmRequest[], query: string, decades: number[], imdbTop?: number) {
  const words = normalize(query).split(' ')
  const rank = (row: FilmRequest) => imdbRank(row.imdb) ?? Infinity
  return data.filter(row => {
    if (imdbTop && rank(row) > imdbTop) return false
    if (decades.length && !decades.includes(row.year - row.year % 10)) return false
    const text = normalize([row.film, row.year, row.place, row.imdb].join(' '))
    return words.every(word => text.includes(word))
  }).sort((a, b) => rank(a) - rank(b) || a.film.localeCompare(b.film, 'en') || a.year - b.year)
}
