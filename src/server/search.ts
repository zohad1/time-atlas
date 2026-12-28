export interface Candidate<T> {
  text: string;
  /** Breaks ties between equally good matches. Larger comes first. */
  importance: number;
  value: T;
}

/** Lower-cases and removes accents, so "malaga" finds "Málaga". */
export function fold(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** Exact match, then start of the name, then start of any word, then anywhere. */
function matchLevel(text: string, query: string): number {
  if (text === query) return 3;
  if (text.startsWith(query)) return 2;
  if (text.includes(` ${query}`)) return 1;
  return text.includes(query) ? 0 : -1;
}

export function rank<T>(query: string, candidates: Candidate<T>[], limit: number): T[] {
  const needle = fold(query.trim());
  if (!needle) return [];
  return candidates
    .map((candidate) => ({ candidate, level: matchLevel(fold(candidate.text), needle) }))
    .filter(({ level }) => level >= 0)
    .sort((a, b) => b.level - a.level || b.candidate.importance - a.candidate.importance)
    .slice(0, limit)
    .map(({ candidate }) => candidate.value);
}
