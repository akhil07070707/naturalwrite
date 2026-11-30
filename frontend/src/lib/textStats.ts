export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  paragraphs: number;
  sentences: number;
}

export function computeTextStats(text: string): TextStats {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      words: 0,
      characters: 0,
      charactersNoSpaces: 0,
      paragraphs: 0,
      sentences: 0,
    };
  }

  const words = trimmed.split(/\s+/).filter(Boolean).length;
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const paragraphs = trimmed
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean).length;
  const sentences = splitIntoSentences(trimmed).length;

  return {
    words,
    characters,
    charactersNoSpaces,
    paragraphs,
    sentences,
  };
}

/**
 * Splits academic text into sentences while respecting common abbreviations
 * like "et al.", "e.g.", "i.e.", "vs.", "Fig.", "Dr.", "P. falciparum".
 */
export function splitIntoSentences(text: string): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];

  // Protect common scientific abbreviations and decimals from naive splitting
  const protectedText = trimmed
    .replace(/\b(et al|e\.g|i\.e|vs|Fig|Figs|Tab|Dr|Prof|No|Vol|approx|ca)\./gi, '$1<DOT>')
    .replace(/\b([A-Z])\.\s+(?=[a-z])/g, '$1<DOT> ')
    .replace(/(\d)\.(\d)/g, '$1<DOT>$2');

  const rawSentences = protectedText.split(/(?<=[.!?])\s+(?=[A-Z0-9"([])/);

  return rawSentences
    .map((s) => s.replace(/<DOT>/g, '.').trim())
    .filter(Boolean);
}
