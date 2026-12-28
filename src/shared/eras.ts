/**
 * Museums paint each gallery a different colour. The atlas does the same:
 * the wall behind the globe changes slowly as you walk through time.
 */
const ERAS = [
  { from: -3400, name: 'First cities', wall: '#5f3323' },
  { from: -1200, name: 'Bronze and iron', wall: '#5a4526' },
  { from: -550, name: 'Classical empires', wall: '#6a2b2c' },
  { from: 500, name: 'Caliphates and kingdoms', wall: '#24493c' },
  { from: 1206, name: 'Mongols and sultans', wall: '#4a3a1f' },
  { from: 1500, name: 'Ocean empires', wall: '#1d4257' },
  { from: 1800, name: 'Industry and colonies', wall: '#3d3350' },
  { from: 1945, name: 'Nation states', wall: '#26454a' },
] as const;

export function eraName(year: number): string {
  return ERAS.findLast((era) => era.from <= year)?.name ?? ERAS[0].name;
}

export function wallColour(year: number): string {
  return ERAS.findLast((era) => era.from <= year)?.wall ?? ERAS[0].wall;
}
