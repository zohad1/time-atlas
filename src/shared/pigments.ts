/** Colours that mapmakers and painters really ground and used. A state keeps one for life. */
export const PIGMENTS = [
  { name: 'Lapis lazuli', hex: '#2f5fa8' },
  { name: 'Cinnabar', hex: '#cf4a30' },
  { name: 'Malachite', hex: '#2c8a66' },
  { name: 'Yellow ochre', hex: '#cf9a30' },
  { name: 'Tyrian purple', hex: '#7d3d6b' },
  { name: 'Verdigris', hex: '#4a9f98' },
  { name: 'Burnt sienna', hex: '#9c5230' },
  { name: 'Orpiment', hex: '#e2b940' },
  { name: 'Indigo', hex: '#3b4679' },
  { name: 'Madder', hex: '#b03a52' },
  { name: 'Terre verte', hex: '#7b8c57' },
  { name: 'Realgar', hex: '#dd7a3c' },
] as const;

export function pigmentHex(index: number): string {
  return PIGMENTS[index % PIGMENTS.length]?.hex ?? PIGMENTS[0].hex;
}
