import { copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { destinations } from './destinations.mjs'
import { strict as assert } from 'node:assert'

const url = 'https://moviescenesirl.suveenellawela.com/'
const title = 'Movie Scenes IRL'
const description = 'Explore 2,000+ scenes on a globe. Find where a movie was filmed and follow the camera tips to recreate the shot.'
const tags = [
  ['name', 'description', description],
  ['name', 'theme-color', '#fbfaf6'],
  ['property', 'og:type', 'website'],
  ['property', 'og:site_name', title],
  ['property', 'og:title', title],
  ['property', 'og:description', description],
  ['property', 'og:url', url],
  ['property', 'og:image', url + 'cover.png'],
  ['property', 'og:image:width', '1536'],
  ['property', 'og:image:height', '1024'],
  ['property', 'og:image:alt', 'A visitor poses for a photo on the Philadelphia Museum of Art steps.'],
  ['name', 'twitter:card', 'summary_large_image'],
  ['name', 'twitter:title', title],
  ['name', 'twitter:description', description],
  ['name', 'twitter:image', url + 'cover.png'],
].map(([type, key, value]) => `<meta ${type}="${key}" content="${value}">`).join('\n    ')

const fonts = ['dm-sans.woff2', 'Gelasio.ttf', 'caveat.woff2']
  .map(file => `<link rel="preload" href="/fonts/${file}" as="font" crossorigin>`).join('\n    ')
const path = 'dist/index.html'
const html = readFileSync(path, 'utf8')
assert(html.includes(`<title>${title}</title>`), 'Expected the Expo web export')
copyFileSync('assets/cover.png', 'dist/cover.png')
copyFileSync('LICENSE', 'dist/LICENSE.txt')
const template = html.replace('</title>\n    ' + fonts + '\n    ' + tags, '</title>')
if (!html.includes(tags)) {
  assert(!html.includes('property="og:url"'), 'Rebuild dist before preparing the Pages export')
  writeFileSync(path, html.replace('</title>', '</title>\n    ' + fonts + '\n    ' + tags))
}
destinations(template.replace('</title>', '</title>\n    ' + fonts), url, JSON.parse(readFileSync('src/catalog/generated.json')))
