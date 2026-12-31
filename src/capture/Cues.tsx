import { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Scene } from '../catalog'
import { guideSteps } from '../guide/framing'

export function Cues({ scene }: { scene: Scene }) {
  const [index, go] = useState(0)
  const steps = scene.handoff ?? guideSteps(scene).map(instruction => ({ role: 'For the photographer', instruction }))
  const { role, instruction } = steps[index]
  const last = index === steps.length - 1
  return <div className="handoff">
    <div className="handoff-instruction" aria-live="polite" aria-atomic="true">
      <strong>{index + 1} / {steps.length} · {role}</strong>
      <p>{instruction}</p>
    </div>
    <div className="handoff-controls">
      <button disabled={!index} onClick={() => go(index - 1)}><ArrowLeft />Back</button>
      <button onClick={() => go(last ? 0 : index + 1)}>{last ? 'Start over' : 'Next cue'}<ArrowRight /></button>
    </div>
  </div>
}
