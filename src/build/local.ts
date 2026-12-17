/** Download progress for the small real models that run inside the browser (see senses.ts). */
export type Progress = { loaded: number; total: number }

export const mb = (bytes: number) => `${(bytes / 1e6).toFixed(bytes > 1e8 ? 0 : 1)} MB`
