// Inventory the metadata actually shipped after holds. Never publish raw media URLs.
export function inventory(scenes) {
  return scenes.flatMap(scene => ['film', 'location'].map(role => {
    const { id, film, year, imdb } = scene
    const item = { id, film, year, imdb, role }
    if (scene.withheld?.includes(role)) return { ...item, status: 'withheld' }
    const isFilm = role === 'film'
    const local = isFilm ? scene.frame : scene.photo
    const image = local || (isFilm ? scene.still : scene.placeView)
    if (!image) return { ...item, status: 'missing' }
    const { source, credit } = image
    const licenseUrl = isFilm ? local?.license : image.licenseUrl
    const terms = isFilm ? undefined : image.license
    const status = licenseUrl ? 'terms linked' : isFilm ? 'commentary review' : 'photo review'
    const delivery = local ? 'bundled' : image.linkedPreview ? 'linked preview' : 'remote'
    return { ...item, status, delivery, source, credit, terms, licenseUrl }
  }))
}

export function summarize(rows) {
  const counts = new Map()
  for (const { role, status } of rows) {
    const key = role + ' / ' + status
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts].sort().map(([key, count]) => key + '  ' + count).join('\n')
}
