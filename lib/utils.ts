// Odstraní úvodní číslo z kroku ("1. text", "1) text", "1 - text" → "text")
export function cleanStep(step: string): string {
  return step.replace(/^\s*\d+[\s.)-]+\s*/, '').trim();
}
