export interface SpeechSuggestion {
  start: number;
  end: number;
  original: string;
  replacements: string[];
  message: string;
  category: string;
  friendlyRU: string;
}

function splitsSurrogate(text: string, index: number) {
  return (
    index > 0 &&
    index < text.length &&
    /[\uD800-\uDBFF]/.test(text[index - 1]) &&
    /[\uDC00-\uDFFF]/.test(text[index])
  );
}

/** Offsets are JavaScript/UTF-16 indices, and only match the checked snapshot. */
export function validSuggestion(text: string, value: unknown): value is SpeechSuggestion {
  if (!value || typeof value !== 'object') return false;
  const s = value as SpeechSuggestion;
  return (
    Number.isInteger(s.start) &&
    Number.isInteger(s.end) &&
    s.start >= 0 &&
    s.end >= s.start &&
    s.end <= text.length &&
    !splitsSurrogate(text, s.start) &&
    !splitsSurrogate(text, s.end) &&
    typeof s.original === 'string' &&
    text.slice(s.start, s.end) === s.original &&
    Array.isArray(s.replacements) &&
    s.replacements.every((r) => typeof r === 'string') &&
    typeof s.message === 'string' &&
    typeof s.category === 'string' &&
    typeof s.friendlyRU === 'string'
  );
}

export function applySpeechSuggestion(text: string, s: SpeechSuggestion, replacement: string) {
  if (!validSuggestion(text, s) || !s.replacements.includes(replacement)) return text;
  return text.slice(0, s.start) + replacement + text.slice(s.end);
}

/** Plain text segments for React rendering; overlapping/empty ranges are omitted. */
export function speechHighlightSegments(text: string, suggestions: SpeechSuggestion[]) {
  const ranges = suggestions
    .filter((s) => validSuggestion(text, s) && s.end > s.start)
    .slice()
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const segments: { text: string; highlighted: boolean }[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) continue;
    if (range.start > cursor)
      segments.push({ text: text.slice(cursor, range.start), highlighted: false });
    segments.push({ text: text.slice(range.start, range.end), highlighted: true });
    cursor = range.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), highlighted: false });
  return segments;
}
