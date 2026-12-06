import type { LabMeta } from '../labs'

export type LabProps = {
  lab: LabMeta
  onExit: () => void
  /** Called at the end with what the learner built, in their own numbers. */
  onFinish: (facts: string[]) => void
}
