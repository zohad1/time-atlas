import { create } from 'zustand';
import { toValidYear } from '@/shared/year';

export interface Place {
  lat: number;
  lng: number;
  /** Known when the place came from search or from the API. */
  name?: string;
}

export type Selection = { kind: 'place'; place: Place } | { kind: 'state'; id: string } | null;

export interface CameraTarget {
  center: [lng: number, lat: number];
  zoom: number;
  /** State to outline on arrival, without opening its panel. */
  highlight?: string | null;
}

interface AtlasState {
  year: number;
  isPlaying: boolean;
  selection: Selection;
  /** Where the globe should fly next. A new object starts a new flight. */
  camera: CameraTarget | null;
  journeyId: string | null;
  setYear: (year: number) => void;
  setPlaying: (isPlaying: boolean) => void;
  select: (selection: Selection) => void;
  flyTo: (camera: CameraTarget) => void;
  startJourney: (journeyId: string | null) => void;
}

export const DEFAULT_YEAR = 1600;

export const useAtlas = create<AtlasState>()((set) => ({
  year: DEFAULT_YEAR,
  isPlaying: false,
  selection: null,
  camera: null,
  journeyId: null,
  setYear: (year) => set({ year: toValidYear(year) }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  select: (selection) => set({ selection }),
  flyTo: (camera) => set({ camera }),
  startJourney: (journeyId) => set({ journeyId, isPlaying: false, selection: null }),
}));
