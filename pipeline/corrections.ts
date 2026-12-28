/**
 * Mistakes in the source dataset that we correct, each with its reason.
 * Keep this list short and evidence-based. Report entries upstream when possible.
 */
export interface Correction {
  /** Name in the dataset. */
  name: string;
  from: number;
  to: number;
  /** The name these years should carry. */
  becomes: string;
  reason: string;
}

export const CORRECTIONS: Correction[] = [
  {
    name: 'Ptolemaic Kingdom',
    from: -331,
    to: -324,
    becomes: 'Macedonian Empire',
    reason:
      'These are the conquests of Alexander the Great, who died in 323 BCE. Ptolemy only became satrap of Egypt after that, and king in 305 BCE. See https://en.wikipedia.org/wiki/Ptolemaic_Kingdom',
  },
];
