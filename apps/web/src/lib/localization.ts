export function localizedText(
  translated: string | null | undefined,
  fallback: string | null | undefined,
): string {
  return typeof translated === 'string' && translated.trim()
    ? translated
    : fallback || '';
}
