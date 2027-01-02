const protectedMarkdownSegments =
  /```[\s\S]*?(?:```|$)|(?<!`)(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)|<!--[\s\S]*?-->|<\/?[A-Za-z](?:[^>"']|"[^"]*"|'[^']*')*>|<![^>]*>|(?:[A-Za-z][A-Za-z\d+.-]*:|www\.)[^\s<>"'`]+|(?<=\]\()[^)\s]+/g;

const alphabetReplacements: Record<string, string> = {
  "O'": 'Ö',
  'O‘': 'Ö',
  'O’': 'Ö',
  Oʼ: 'Ö',
  "o'": 'ö',
  'o‘': 'ö',
  'o’': 'ö',
  "G'": 'Ğ',
  'G‘': 'Ğ',
  'G’': 'Ğ',
  Gʼ: 'Ğ',
  "g'": 'ğ',
  'g‘': 'ğ',
  'g’': 'ğ',
  SH: 'Ş',
  Sh: 'Ş',
  sh: 'ş',
  CH: 'Ç',
  Ch: 'Ç',
  ch: 'ç',
};

function convertPlainText(text: string): string {
  return text.replace(
    /O['‘’ʼ]|o['‘’]|G['‘’ʼ]|g['‘’]|SH|Sh|sh|CH|Ch|ch/g,
    (match) => alphabetReplacements[match]
  );
}

export function convertToNewUzbekAlphabet(text: string): string {
  let converted = '';
  let cursor = 0;

  for (const match of text.matchAll(protectedMarkdownSegments)) {
    const index = match.index ?? 0;
    converted += convertPlainText(text.slice(cursor, index));
    converted += match[0];
    cursor = index + match[0].length;
  }

  return converted + convertPlainText(text.slice(cursor));
}
