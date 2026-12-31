import type { Scene } from '../catalog/schema'

export function framingSteps(scene: Pick<Scene, 'hint' | 'filesOnly' | 'angle' | 'setup'>) {
  const hint = scene.hint ?? 'Choose a fixed point in the background. Line up the horizon before placing your subject.'
  const steps = hint.trim().split(/(?<=[.!?])\s+(?=[A-Z])/)
  if (scene.setup) return [scene.setup, ...steps]
  if (steps.length > 1) return steps
  const first = scene.filesOnly
    ? 'Choose a permitted spot with a similar background for your version.'
    : scene.angle === 'aligned' || scene.angle === 'similar'
      ? 'Find a landmark in both images and check where it meets the edge of the frame.'
      : 'Use the photo to identify the location. Follow the film frame for the camera angle.'
  return [first, hint]
}

export function guideSteps(scene: Scene) {
  const steps = framingSteps(scene)
  for (const { label, instruction } of scene.frame?.anchors ?? []) steps.push(`${label}. ${instruction}`)
  return steps
}

export function panelLayout(film: number, location: number) {
  const clamp = (ratio: number) => Math.min(2.5, Math.max(1.15, ratio))
  const left = clamp(film)
  const right = clamp(location)
  return [Math.max(left, right * .74), Math.max(right, left * .74)]
}
