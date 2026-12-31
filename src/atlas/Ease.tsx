import type { Listing } from '../catalog'

const easeLabels = ['Unavailable on site', 'Difficult', 'Plan ahead', 'Straightforward', 'Very easy']

export function Ease({ scene, compact = false }: { scene: Listing; compact?: boolean }) {
  const n = scene.ease
  if (!n) return null
  const label = easeLabels[n - 1]
  return <span className="ease" role="img" aria-label={`Ease of recreation ${n} out of 5. ${label}`} title={`Ease of recreation · ${n}/5 · ${label}`}>
    <span className="ease-scale" aria-hidden="true">
      {easeLabels.map((item, i) => <i key={item} className={i < n ? 'filled' : ''} />)}
    </span>
    Ease of recreation {n}/5{!compact && <span className="ease-label"> · {label}</span>}
  </span>
}
