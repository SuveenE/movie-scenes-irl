import { ArrowRight } from 'lucide-react'
import { walks } from './walks'
import './entry.css'

export function CityTrip({ city, country }: { city: string; country: string }) {
  const walk = walks.find(w => w.city === city && w.country === country)
  return walk ? <div className="trip-links">
    <a href={'#trip/' + walk.slug}>{city} film walk · {walk.stops.length} stops <ArrowRight /></a>
    <span>{walk.stops.map(s => s.name).join(' → ')}</span>
  </div> : null
}

export function SavedTrips({ saved }: { saved: Set<string> }) {
  return <div className="trip-links">
    <a href="#trip/new">{saved.size ? 'Plan a trip from saved scenes' : 'Plan a trip'} <ArrowRight /></a>
    {walks.map(w => <a key={w.slug} href={'#trip/' + w.slug}>{w.city} film walk</a>)}
  </div>
}
