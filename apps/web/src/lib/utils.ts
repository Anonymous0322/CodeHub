export function toModernUzbek(text: string): string {
  return text
    .replace(/[Oo][\u02bb\u02bc\u2018\u2019']/g, match => match[0] === 'O' ? 'Ö' : 'ö')
    .replace(/[Gg][\u02bb\u02bc\u2018\u2019']/g, match => match[0] === 'G' ? 'Ğ' : 'ğ')
    .replace(/sh|ch/gi, match => {
      const letter = match.toLowerCase() === 'sh' ? 'Ş' : 'Ç';
      return match[0] === match[0].toUpperCase() ? letter : letter.toLowerCase();
    });
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatTime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function cn(...classes: (string | undefined | null | boolean)[]) {
  return classes.filter(Boolean).join(' ');
}

/**
 * Converts double-escaped literal newline/tab sequences (e.g. `\\n`, `\\r\\n`, `\\t`)
 * produced by some AI JSON responses into real line breaks and tabs,
 * while preserving intentional `\n` / `\t` escapes inside quoted string literals.
 */
export function normalizeEscapedText(input: string | null | undefined): string {
  if (!input) return '';
  let text = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!text.includes('\\n') && !text.includes('\\t') && !text.includes('\\r')) {
    return text;
  }

  let result = '';
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    // Inside string literal: keep escape sequences intact, only handle quote closing.
    if (inSingle || inDouble || inTemplate) {
      if (ch === '\\' && next !== undefined) {
        result += ch + next;
        i += 1;
        continue;
      }
      if (inSingle && ch === "'") inSingle = false;
      else if (inDouble && ch === '"') inDouble = false;
      else if (inTemplate && ch === '`') inTemplate = false;
      result += ch;
      continue;
    }

    // Outside string literals: convert double-escaped newlines/tabs to real whitespace.
    if (ch === '\\' && next === 'r' && text[i + 2] === '\\' && text[i + 3] === 'n') {
      result += '\n';
      i += 3;
      continue;
    }
    if (ch === '\\' && (next === 'n' || next === 'r')) {
      result += '\n';
      i += 1;
      continue;
    }
    if (ch === '\\' && next === 't') {
      result += '  ';
      i += 1;
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === '`') inTemplate = true;
    result += ch;
  }

  return result;
}
