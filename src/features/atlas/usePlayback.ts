import { useEffect } from 'react';
import { positionToYear, yearToPosition } from '@/shared/timeScale';
import { FIRST_YEAR } from '@/shared/year';
import { useAtlas } from './store';

/** Seconds to play from the first year to the last. */
const DURATION = 75;

/** Moves time forward while playing. Follows the timeline scale, so quiet ages pass quickly. */
export function usePlayback(): void {
  const isPlaying = useAtlas((state) => state.isPlaying);

  useEffect(() => {
    if (!isPlaying) return;
    const { year, setYear, setPlaying } = useAtlas.getState();
    let position = yearToPosition(year);
    if (position >= 1) {
      position = 0;
      setYear(FIRST_YEAR);
    }
    let shown = useAtlas.getState().year;
    let previousTime = performance.now();
    let frame = requestAnimationFrame(function tick(time) {
      const current = useAtlas.getState().year;
      // Someone moved the timeline while it was playing. Continue from there.
      if (current !== shown) position = yearToPosition(current);
      // Cap the step, so returning to a background tab does not skip centuries.
      position = Math.min(1, position + Math.min(time - previousTime, 100) / 1000 / DURATION);
      previousTime = time;
      shown = positionToYear(position);
      if (shown !== current) setYear(shown);
      if (position >= 1) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);
}
