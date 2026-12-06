import type { Pose } from '../content/types'

const BASE = import.meta.env.BASE_URL

/** Poses that also have a short looping animation in public/papi/anim. */
const ANIMATED: Pose[] = ['happy', 'learning', 'proud', 'oops', 'level-up']

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const papiSrc = (pose: Pose, animated = false) =>
  animated && ANIMATED.includes(pose) && !calm() ? `${BASE}papi/anim/${pose}.webp` : `${BASE}papi/${pose}.webp`

type Props = {
  pose: Pose
  size?: number
  /** idle: gentle float. pop: bouncy entrance. jump: celebration hop. */
  motion?: 'idle' | 'pop' | 'jump' | 'none'
  /** Play the looping animation for this pose, when it has one. */
  animated?: boolean
  className?: string
}

/** Papi, the little origami AI buddy (cut-out art in public/papi). Best on light paper surfaces. */
export function Papi({ pose, size = 160, motion = 'idle', animated = false, className = '' }: Props) {
  const moving = animated && ANIMATED.includes(pose) && !calm()
  return (
    <div className={`papi papi--${motion} ${moving ? 'papi--anim' : ''} ${className}`} style={{ width: size }}>
      <img key={pose} src={papiSrc(pose, animated)} alt={`Papi looking ${pose.replace('-', ' ')}`} draggable={false} />
    </div>
  )
}

export function preloadPapi(poses: Pose[], animated = false) {
  poses.forEach((p) => {
    const img = new Image()
    img.src = papiSrc(p, animated)
  })
}
