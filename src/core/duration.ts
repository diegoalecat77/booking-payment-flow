export const MIN_DURATION_MINUTES = 15;
export const MAX_DURATION_MINUTES = 8 * 60;
export const DURATION_STEP_MINUTES = 15;

export function isDurationStepAligned(durationMinutes: number): boolean {
  return Number.isInteger(durationMinutes) && durationMinutes % DURATION_STEP_MINUTES === 0;
}
