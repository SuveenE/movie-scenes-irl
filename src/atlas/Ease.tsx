import type { Scene } from '../catalog'

const labels = ['Unavailable on site', 'Difficult', 'Plan ahead', 'Straightforward', 'Very easy']

export function Ease({ scene, compact = false }: { scene: Scene; compact?: boolean }) {
  const n = scene.ease
  if (!n) return null
  const label = labels[n - 1]
  return <span className="ease" role="img" aria-label={`Ease of recreation ${n} out of 5. ${label}`} title={label}>
    <span className="ease-scale" aria-hidden="true">
      {labels.map((item, i) => <i key={item} className={i < n ? 'filled' : ''} />)}
    </span>
    Ease {n}/5{!compact && <span className="ease-label"> · {label}</span>}
  </span>
}
