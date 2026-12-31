import { useState } from 'react'
import { Download } from 'lucide-react'
import type { Listing, Scene } from '../catalog'
import { readGuide } from '../catalog/useGuide'
import { guideSteps } from '../guide/framing'

function escape(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

function link(url: string, label: string) {
  return '<a rel="noreferrer" href="' + escape(url) + '">' + escape(label) + '</a>'
}

async function localPhoto(photo: NonNullable<Scene['photo']>) {
  const response = await fetch('/places/' + photo.file, { redirect: 'error' })
  const blob = await response.blob()
  if (!response.ok || blob.type !== 'image/webp') throw new Error('Photo unavailable')
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(blob)
  })
  return `<figure><img src="${data}" alt="${escape(photo.alt)}">
    <figcaption>${link(photo.source, photo.credit)} · ${link(photo.licenseUrl, photo.license)} · WebP copy
    ${escape(photo.note ?? '')}</figcaption></figure>`
}

async function stop(item: Listing, index: number) {
  const s = await readGuide(item)
  const point = s.cameraSpot ?? s
  const coords = point.lat + ',' + point.lon
  const maps = 'https://www.google.com/maps/search/?api=1&query=' + coords
  const guide = location.origin + '/#scene/' + s.id
  const steps = s.handoff?.map(cue => cue.role + ' · ' + cue.instruction) ?? guideSteps(s)
  return `<section><small>Stop ${index + 1} · ${escape(s.city + ', ' + s.country)}</small>
    <h2>${escape(s.film)} (${s.year})</h2>
    <p><b>${escape(s.place)}</b><br>${escape(s.scene)} ${escape(s.cue?.time ?? s.frame?.time ?? '')}</p>
    ${s.caution ? '<aside>' + escape(s.caution) + '</aside>' : ''}
    ${s.recreation?.rules ? link(s.recreation.rules, 'Venue rules') : ''}
    <p>${s.cameraSpot ? link(s.cameraSpot.source, 'Camera position') + ' · ' + escape(s.cameraSpot.note) : 'Approximate venue'} · ${link(maps, coords)}</p>
    ${s.photo ? await localPhoto(s.photo) : ''}
    <ol>${steps.map(step => '<li>' + escape(step) + '</li>').join('')}</ol>
    ${link(guide, 'Open guide')} · ${link(s.source, 'Location source')}</section>`
}

async function download(items: Listing[]) {
  const stops = await Promise.all(items.map(stop))
  const html = `<!doctype html><html lang="en"><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>My film trip | Movie Scenes IRL</title>
    <style>body{max-width:38rem;margin:auto;padding:1.2rem;font:17px/1.55 system-ui;color:#182639;background:#fbfaf6}
    h1,h2{font: bold 1.6rem Georgia;margin:.5rem 0}a{color:#963b19}li{margin:.6rem 0}
    section{margin:2rem 0;border-top:1px solid;padding:1.2rem 0}aside{border-left:3px solid #c97b29;padding-left:1rem}
    figure{margin:0}img{max-width:100%;max-height:20rem}figcaption{font-size:.85rem} @media print{section+section{break-before:page}}</style>
    <h1>Movie Scenes <i>irl</i> · My film trip</h1>
    <p>Check access before each stop. Maps, film frames and source links need an internet connection.</p>
    ${stops.join('')}</html>`
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  a.download = 'movie-scenes-irl-trip.html'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}

export function Offline({ items }: { items: Listing[] }) {
  const [state, set] = useState<'idle' | 'busy' | 'error'>('idle')
  async function save() {
    set('busy')
    try {
      await download(items)
      set('idle')
    } catch { set('error') }
  }
  return <button onClick={save} disabled={state === 'busy'} aria-live="polite"
    title="Download stops, framing tips and reusable photos as an offline HTML file">
    <Download /> {state === 'busy' ? 'Preparing…' : state === 'error' ? 'Retry download' : 'Offline guide'}
  </button>
}
