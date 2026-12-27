const linkPublishers = [
  '4filming.com', 'bfi.org.uk', 'clip.cafe', 'coeval-magazine.com', 'looper.com',
  'nofilmschool.com', 'shotdeck.com', 'thennowmovielocations.com', 'youtube.com', 'zurnalaskinas.lt',
]

const reviewedFilmSources = new Set([
  'almostginger.com',
  'archmoods.com',
  'beforesandafters.com',
  'bloggingbycinemalight.blogspot.com',
  'cinemasojourns.com',
  'classicmovieratings.com',
  'extstreet.com',
  'film-grab.com',
  'filmoblivion.com',
  'filmoffice.visitbruges.be',
  'filmquarterly.org',
  'fromtailorswithlove.co.uk',
  'genery.io',
  'heathermcreads.wordpress.com',
  'hkmacaufilmtvlocations.blogspot.com',
  'hudson-film-festival-2023.webflow.io',
  'londononlocation.co.uk',
  'mediaby-peter.blogspot.com',
  'movie-screencaps.com',
  'movie-tourist.blogspot.com',
  'movieloci.com',
  'moviemaps.org',
  'moviesandmania.com',
  'nickipoststravelstuff.com',
  'notesoncinematograph.blogspot.com',
  'pinthescene.com',
  'robdavistelford.co.uk',
  'templeofdoomlocation.blogspot.com',
  'thevintagecameo.com',
  'tokyofox.net',
  'trailersfromhell.com',
  'www.atlasofwonders.com',
  'www.cleverghost.net',
  'www.doblu.com',
  'www.extstreet.com',
  'www.filmapia.com',
  'www.gomantaktimes.com',
  'www.highdefwatch.com',
  'www.horrorhomeroom.com',
  'www.imcdb.org',
  'www.komeindiafilm.com',
  'www.lieuxtournage.fr',
  'www.livingfilms.com',
  'www.movieandgame.fr',
  'www.photobibliothek.ch',
  'www.provideocoalition.com',
  'www.sceen-it.com',
  'www.set-jetter.com',
  'www.terra.com.br',
])

function publisher(url) {
  const host = new URL(url).hostname
  return linkPublishers.find(domain => host === domain || host.endsWith('.' + domain))
}

function sourcePage(url) {
  return publisher(url) === 'bfi.org.uk' ? 'https://www.bfi.org.uk/' : url
}

const asset = image => new URL(image.url).href.split('#')[0]

function hasPhotoTerms({ license, licenseUrl }) {
  if (!license || !licenseUrl) return false
  return /^https:\/\/creativecommons\.org\/(?:licenses\/by(?:-nc)?(?:-sa)?|publicdomain\/(?:zero|mark))\/(?:1\.0|2\.[015]|[34]\.0)(?:\/[a-z]{2,3})?(?:\/deed\.en)?\/?$/.test(licenseUrl)
    || licenseUrl === 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3'
}

function citation(image, reason) {
  return { source: sourcePage(image.source), credit: image.credit, reason }
}

export function publicationCatalog(scenes) {
  const links = new Map()
  for (const { still, placeView } of scenes) {
    if (still && !reviewedFilmSources.has(new URL(still.source).hostname)) links.set(asset(still), 'new film publisher')
    if (still?.screenPosition && !placeView?.screenPosition) {
      const other = still.otherPanel
      const accounted = other === 'film' || (other === 'location' && placeView && hasPhotoTerms(placeView))
        || (typeof other === 'object' && hasPhotoTerms(other))
      if (!accounted) links.set(asset(still), 'unverified crop')
    }
    if (placeView && !hasPhotoTerms(placeView)) links.set(asset(placeView), 'unverified photo terms')
    for (const image of [still, placeView]) {
      if (image && (publisher(image.source) || publisher(image.url))) {
        links.set(asset(image), 'publisher restrictions')
      }
    }
  }
  return scenes.map(scene => {
    const { still, placeView } = scene
    const film = still && links.get(asset(still))
    const location = placeView && links.get(asset(placeView))
    if (!film && !location) return scene

    const sourceOnly = {}
    const copy = { ...scene, sourceOnly }
    for (const field of ['source', 'reference', 'shot']) {
      if (copy[field]) copy[field] = sourcePage(copy[field])
    }
    if (film) {
      sourceOnly.film = citation(still, film === 'unverified photo terms' ? 'shared photo file' : film)
      delete copy.still
    }
    if (location) {
      sourceOnly.location = citation(placeView, location)
      delete copy.placeView
    }
    delete copy.angle
    return copy
  })
}
