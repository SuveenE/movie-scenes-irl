import { chartDate, chartSource, imdbRank } from '../src/catalog/chart.ts'
import { filterScenes } from '../src/catalog/filters.ts'
import { findRequests, locationSource, suggestionLink } from '../src/catalog/research.ts'
import { createSearch } from '../src/catalog/search.ts'
import { applyHolds } from '../tools/holds.mjs'
import { inventory } from '../tools/rights.mjs'

const chart = { date: chartDate, source: chartSource }

function summary(scene) {
  const { id, film, year, imdb, place, city, country, ease, angle } = scene
  return {
    id, film, year, imdb, imdbRank: imdbRank(imdb), scene: scene.scene,
    place, city, country, ease, angle, guide: '#scene/' + id,
  }
}

export function createAtlas(catalog, holds, requests = []) {
  const known = new Set(catalog.map(s => s.imdb))
  const missing = requests.filter(row => {
    if (known.has(row.imdb)) return false
    known.add(row.imdb)
    return true
  })
  const scenes = applyHolds(catalog, holds)
    .filter(s => !s.withheld?.length)
    .sort((a, b) => a.film.localeCompare(b.film, 'en') || a.year - b.year || a.id.localeCompare(b.id, 'en'))
  const byId = new Map(scenes.map(s => [s.id, s]))
  const { search } = createSearch(scenes)

  function searchScenes({ query = '', scores = [], decades = [], angles = [], imdbTop, sort, framesOnly = false, offset = 0, limit = 10 }) {
    const matches = filterScenes(search(scenes, query), {
      query, ease: scores, decade: decades, angle: angles, imdb: imdbTop, sort, framesOnly,
    }, imdbRank)
    return {
      chart, totalScenes: matches.length,
      totalFilms: new Set(matches.map(s => s.imdb ?? s.film + '|' + s.year)).size,
      nextOffset: offset + limit < matches.length ? offset + limit : null,
      scenes: matches.slice(offset, offset + limit).map(summary),
    }
  }

  function getScene(id) {
    const s = byId.get(id)
    if (!s) return
    return {
      ...summary(s), chart, lat: s.lat, lon: s.lon,
      maps: `https://www.google.com/maps/search/?api=1&query=${s.lat},${s.lon}`,
      description: s.description, analysis: s.analysis, hint: s.hint, caution: s.caution,
      photoNote: (s.photo ?? s.placeView)?.note, anchors: s.frame?.anchors,
      accessRules: s.recreation?.rules, filesOnly: s.filesOnly,
      time: s.frame?.time, edition: s.frame?.edition, cue: s.cue,
      source: s.source, reference: s.reference, shot: s.shot, credits: s.credits,
      imageCredits: inventory([s]),
    }
  }

  function searchFrameRequests({ query = '', decades = [], imdbTop, offset = 0, limit = 10 }) {
    const matches = findRequests(missing, query, decades, imdbTop)
    return {
      chart, totalFilms: matches.length,
      notice: 'Research leads only. Verify the frame, location and access before planning a visit.',
      nextOffset: offset + limit < matches.length ? offset + limit : null,
      requests: matches.slice(offset, offset + limit).map(row => ({
        film: row.film, year: row.year, imdb: row.imdb, imdbRank: imdbRank(row.imdb),
        frameGallery: row.frames, trailer: row.trailer, locationLead: row.place,
        locationSource: locationSource(row), suggest: suggestionLink(row),
      })),
    }
  }

  return { searchScenes, getScene, searchFrameRequests }
}
