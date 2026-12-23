/** Scripts written without spaces, where one character is most of a token. */
const UNSPACED = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Hangul}";
const PIECES = new RegExp(`(?<unspaced>[${UNSPACED}])|(?<word>(?:(?![${UNSPACED}])[\\p{L}\\p{M}])+)|[^\\s]`, "gu");

const TOKENS_PER_UNSPACED = 0.6;
/** Longer words are split into parts. */
const LONGEST_TOKEN = 9;

/**
 * Estimates the tokens in a text: one for each word, digit and mark. Every provider counts differently, so an
 * exact count would be exact for only one. Against Google's counter it was within 7% for English text and most
 * code, and within 26% for the other languages we tried. The common "characters / 4" was out by up to 63%.
 */
export function estimateTokens(text: string): number {
  let tokens = 0;
  for (const { groups } of text.matchAll(PIECES)) {
    if (groups?.unspaced) tokens += TOKENS_PER_UNSPACED;
    else tokens += groups?.word ? Math.ceil(groups.word.length / LONGEST_TOKEN) : 1;
  }
  return Math.ceil(tokens);
}

/** Two significant figures, because the estimate is no better than that. */
export function roundEstimate(tokens: number): number {
  const step = 10 ** Math.max(Math.floor(Math.log10(Math.max(tokens, 1))) - 1, 0);
  return Math.round(tokens / step) * step;
}
