import type { Listing } from './schema'

export const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

const aliases = new Map<string, { series?: string, names: string[] }>()
function register(ids: string[], series: string | undefined, ...otherNames: string[]) {
  const names = series ? [series, ...otherNames] : otherNames
  for (const id of ids) aliases.set(id, { series, names })
}

register(['tt0096895', 'tt0372784', 'tt0468569', 'tt1345836', 'tt2975590', 'tt1877830'], 'Batman', 'Gotham City')
register(['tt7286456'], undefined, 'Gotham City')
register(['tt0082971'], 'Indiana Jones')
register(['tt0241527'], 'Harry Potter', "Harry Potter and the Sorcerer's Stone")
register(['tt0120737', 'tt0167260', 'tt0167261'], 'The Lord of the Rings', 'LOTR')
register(['tt0145487', 'tt0316654', 'tt0948470', 'tt2250912', 'tt6320628', 'tt10872600'], 'Spider-Man', 'Spiderman')
register([
  'tt0055928', 'tt0057076', 'tt0058150', 'tt0064757', 'tt0066995', 'tt0070328', 'tt0071807', 'tt0076752',
  'tt0079574', 'tt0082398', 'tt0086006', 'tt0086034', 'tt0090264', 'tt0093428', 'tt0113189', 'tt0120347',
  'tt0143145', 'tt0246460', 'tt0381061', 'tt0830515', 'tt1074638', 'tt2379713', 'tt2382320',
], 'James Bond', '007')

function filmAliases(scene: Listing) {
  return aliases.get(scene.imdb ?? '')?.names ?? []
}

export function seriesName(scene: Listing) {
  return aliases.get(scene.imdb ?? '')?.series
}

const seriesTerms = new Set([...aliases.values()].flatMap(entry => entry.names.map(normalize)))
type Destination = Pick<Listing, 'city' | 'country'> & { term?: string }
const cityNames = [
  ['Chicago', 'Chicago IL', 'Chicago Illinois'],
  ['New York City', 'New York', 'NYC', 'New York NY'],
  ['Washington, D.C.', 'Washington, DC'],
  ['Los Angeles', 'Los Angeles CA'],
  ['San Francisco', 'SF', 'San Francisco CA'],
  ['Las Vegas', 'Las Vegas NV'],
]
const cityAliases = new Map(cityNames.flatMap(names => names.map(name => [normalize(name), names] as const)))
const countryAliases = new Map([
  ['United States', ['USA', 'US']],
  ['United Kingdom', ['UK']],
])

const countryNames = new Map([...countryAliases].flatMap(([country, names]) =>
  [country, ...names].map(name => [normalize(name), country] as const)))

function queryText(text: string) {
  return normalize(text).replace(
    /\b(?:(?:what|which)(?: are the)? )?(?:movies|films)(?: (?:were |are )?(?:filmed|recorded|shot|made))? in /,
    (_, offset) => offset ? 'in ' : '',
  )
}

export function createSearch(catalog: Listing[]) {
  const places = new Map<string, Destination | undefined>()
  const titles = new Set<string>()
  const entries = new Map<string, { city: string, words: string }>()
  for (const scene of catalog) {
    const { country } = scene
    titles.add(normalize(scene.film))
    const names = cityAliases.get(normalize(scene.city)) ?? [scene.city]
    const city = names[0]
    for (const name of names) {
      for (const suffix of ['', country, ...(countryAliases.get(country) ?? [])]) {
        const key = normalize(name + ' ' + suffix)
        const ambiguous = places.has(key) && places.get(key)?.country !== country
        places.set(key, ambiguous ? undefined : { city, country })
      }
    }
    const words = normalize([scene.film, scene.year, ...names, scene.place, country, scene.scene,
      scene.recreation?.title, ...filmAliases(scene)].join(' '))
    entries.set(scene.id, { city: normalize(city), words: ' ' + words + ' ' })
  }

  function lookup(query: string) {
    const trip = query.replace(/^(?:(?:i m|i am) )?(?:going to|visiting) /, '').replace(/ (?:today|tomorrow|this weekend)$/, '')
    return places.get(query) ?? places.get(trip.replace(/ (?:movies|films|filming locations)$/, ''))
  }

  function resolve(query: string): Destination | undefined {
    const place = lookup(query)
    if (place || titles.has(query)) return place
    const separator = query.lastIndexOf(' in ')
    if (separator >= 0) {
      const city = lookup(query.slice(separator + 4))
      if (city) return { ...city, term: query.slice(0, separator) }
    }
    for (const term of seriesTerms) {
      const rest = query.startsWith(term + ' ') ? query.slice(term.length + 1)
        : query.endsWith(' ' + term) ? query.slice(0, -term.length - 1) : ''
      const city = rest && lookup(rest)
      if (city) return { ...city, term }
    }
  }

  function search(collection: Listing[], text: string) {
    const query = queryText(text)
    if (!query) return collection
    const country = countryNames.get(query)
    if (country) return collection.filter(scene => scene.country === country)
    const place = resolve(query)
    const city = place && normalize(place.city)
    const term = place ? place.term : query
    const words = term ? term.split(' ') : []
    return collection.filter(scene => {
      const entry = entries.get(scene.id)
      if (!entry || (place && (entry.city !== city || scene.country !== place.country))) return false
      return words.every(word => entry.words.includes(word === '007' ? ' 007 ' : word))
    })
  }

  return { search, destination: (text: string) => resolve(queryText(text)) }
}
