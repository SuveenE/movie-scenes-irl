// Inventory the metadata actually shipped after holds. Never publish raw media URLs.
export function inventory(scenes) {
  return scenes.flatMap(scene => ['film', 'location'].map(role => {
    const { id, film, year, imdb } = scene
    const item = { id, film, year, imdb, role }
    if (scene.withheld?.includes(role)) return { ...item, status: 'withheld' }
    const link = scene.sourceOnly?.[role]
    if (link) return { ...item, ...link, status: 'source only', delivery: 'link' }
    const isFilm = role === 'film'
    const local = isFilm ? scene.frame : scene.photo
    const image = local || (isFilm ? scene.still : scene.placeView)
    if (!image) return { ...item, status: 'missing' }
    const { source, credit } = image
    const licenseUrl = isFilm ? local?.license : image.licenseUrl
    const terms = isFilm ? undefined : image.license
    const commentary = isFilm && !licenseUrl && scene.analysis && scene.credits?.sources?.length
    const status = licenseUrl ? 'terms linked' : commentary ? 'commentary use' : isFilm ? 'commentary review' : 'photo review'
    const delivery = local ? 'bundled' : image.linkedPreview ? 'linked preview' : 'remote'
    const row = { ...item, status, delivery, source, credit, terms, licenseUrl }
    if (commentary) row.analysis = scene.analysis
    if (isFilm && image.otherPanel) row.otherPanel = image.otherPanel
    return row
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
