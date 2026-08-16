// Bezpečné získání chybové zprávy z unknown error.
export function getErrorMessage(error: unknown, fallback = 'Neznámá chyba'): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return fallback;
}
