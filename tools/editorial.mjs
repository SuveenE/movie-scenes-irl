import { isPanelPair } from '../src/catalog/schema.ts'

const asset = url => new URL(url).href.split('#')[0]

export function checkCommentary(catalog) {
  const commentary = new Set()
  const filmFiles = new Set(catalog.filter(s => s.still).map(s => asset(s.still.url)))
  for (const scene of catalog) {
    const { id, still, frame, analysis, description, hint, credits, placeView } = scene
    if (placeView && filmFiles.has(asset(placeView.url)) && !isPanelPair(scene)) {
      throw new Error(`${id}: a film image cannot be a location preview`)
    }
    const filmPage = (still || frame)?.source
    const pages = [scene.recreation?.source, scene.recreation?.clip, scene.recreation?.rules, scene.source, scene.reference, scene.shot, scene.cue?.source, filmPage,
      placeView?.source, placeView?.licenseUrl, scene.photo?.source, scene.photo?.licenseUrl, frame?.license,
      ...(credits?.sources ?? [])]
    for (const page of pages.filter(Boolean)) {
      if (filmFiles.has(asset(page)) || (page === filmPage && /\.(?:avif|webp|png|jpe?g|gif)$/i.test(new URL(page).pathname))) {
        throw new Error(`${id}: cite a source page instead of a raw image`)
      }
    }
    if (!still && !frame) continue
    if (!credits || !analysis || analysis === description || analysis === hint || commentary.has(analysis)) {
      throw new Error(`${id}: a film reference needs sourced credits and its own shot analysis`)
    }
    commentary.add(analysis)
  }
}
