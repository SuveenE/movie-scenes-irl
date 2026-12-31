import './passport.css'
import { scenes } from '../catalog'

export function Passport({ completed, selected }: { completed: Set<string>; selected?: string }) {
  const stops = scenes.filter(s => completed.has(s.id))
  const films = new Set(stops.map(s => s.imdb ?? s.film + s.year))
  const cities = new Set(stops.map(s => s.city + ', ' + s.country))
  const countries = [...new Set(stops.map(s => s.country))].sort()
  return <section className="passport" aria-label="Movie passport">
    <strong>Movie passport</strong>
    <span>{films.size} {films.size === 1 ? 'film' : 'films'} · {cities.size} {cities.size === 1 ? 'city' : 'cities'} · {countries.length} {countries.length === 1 ? 'country' : 'countries'}</span>
    <small>Private to this browser</small>
    {!!countries.length && <div>
      {selected && <a href="#saved?done=1">All countries</a>}
      {countries.map(country =>
        <a key={country} href={'#saved?done=1&country=' + encodeURIComponent(country)}
          aria-current={selected === country ? 'page' : undefined}>{country}</a>
      )}
    </div>}
  </section>
}
