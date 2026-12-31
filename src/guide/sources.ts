import type { Scene } from '../catalog/schema'

const publishers = new Map([
  ['atlasofwonders.com', 'Atlas of Wonders'],
  ['bfi.org.uk', 'British Film Institute'],
  ['catalog.afi.com', 'AFI Catalog'],
  ['extstreet.com', 'Ext.Street'],
  ['filmapia.com', 'Filmapia'],
  ['filmoblivion.com', 'Film Oblivion'],
  ['hkmacaufilmtvlocations.blogspot.com', 'Hong Kong and Macau Film & TV Locations'],
  ['imdb.com', 'IMDb'],
  ['lieuxtournage.fr', 'LieuxTournage'],
  ['metatake.net', 'Metatake'],
  ['movie-tourist.blogspot.com', 'Movie Tourist'],
  ['movieloci.com', 'Movieloci'],
  ['moviemaps.org', 'MovieMaps'],
  ['reelstreets.com', 'Reelstreets'],
  ['sceen-it.com', 'SCEEN IT'],
  ['set-jetter.com', 'Set-Jetter'],
  ['thennowmovielocations.com', 'Then & Now Movie Locations'],
  ['tokyofox.net', 'Tokyo Fox'],
  ['wikidata.org', 'Wikidata'],
  ['wikipedia.org', 'Wikipedia'],
  ['youtube.com', 'YouTube'],
  ['zenodo.org', 'Zenodo'],
])

const languages = new Intl.DisplayNames('en', { type: 'language' })

function publisher(href: string) {
  const host = new URL(href).hostname.replace(/^www\./, '')
  const language = host.match(/^([a-z]{2,3})\.wikipedia\.org$/)?.[1]
  if (language) return language === 'en' ? 'Wikipedia' : `Wikipedia (${languages.of(language)})`
  return publishers.get(host) ?? host
}

export function guideSources(scene: Scene) {
  const links = new Map<string, Set<string>>()
  function add(href: string | undefined, purpose: string) {
    if (!href) return
    const purposes = links.get(href) ?? new Set<string>()
    links.set(href, purposes.add(purpose))
  }

  add(scene.source, 'Location')
  add(scene.cameraSpot?.source, 'Camera spot')
  if (scene.still?.source === scene.source) {
    add(scene.source, scene.still.kind === 'still' ? 'Film still' : 'Film frame')
  }
  add(scene.shot, 'Scene comparison')
  add(scene.reference, 'Further reading')
  for (const href of scene.credits?.sources ?? []) add(href, 'Film credits')
  if (scene.metatake) add('https://zenodo.org/records/21336968', 'Source dataset')
  if (scene.imdb) add(`https://www.imdb.com/title/${scene.imdb}/mediaindex/`, 'Photo gallery')

  return Array.from(links, ([href, purposes]) => ({ href, publisher: publisher(href), purposes: [...purposes] }))
}
