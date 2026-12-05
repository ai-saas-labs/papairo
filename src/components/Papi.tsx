import type { Pose } from '../content/types'

const BASE = import.meta.env.BASE_URL

export const papiSrc = (pose: Pose) => `${BASE}papi/${pose}.webp`

type Props = {
  pose: Pose
  size?: number
  /** idle: gentle float. pop: bouncy entrance. jump: celebration hop. */
  motion?: 'idle' | 'pop' | 'jump' | 'none'
  className?: string
}

/** Papi, the little origami AI buddy (cut-out art in public/papi). Best on light paper surfaces. */
export function Papi({ pose, size = 160, motion = 'idle', className = '' }: Props) {
  return (
    <div className={`papi papi--${motion} ${className}`} style={{ width: size }}>
      <img key={pose} src={papiSrc(pose)} alt={`Papi looking ${pose.replace('-', ' ')}`} draggable={false} />
    </div>
  )
}

export function preloadPapi(poses: Pose[]) {
  poses.forEach((p) => {
    const img = new Image()
    img.src = papiSrc(p)
  })
}
