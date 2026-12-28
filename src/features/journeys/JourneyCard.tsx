import { useEffect, useState } from 'react';
import { formatYear } from '@/shared/year';
import { useAtlas } from '../atlas/store';
import styles from './Journeys.module.css';
import type { Journey } from './journeys';

/** Walks through the stops of a journey, moving the globe and the year. */
export function JourneyCard({ journey }: { journey: Journey }) {
  const [index, setIndex] = useState(0);
  const stop = journey.stops[index];

  useEffect(() => {
    if (!stop) return;
    const { setYear, setPlaying, select, flyTo } = useAtlas.getState();
    setPlaying(false);
    setYear(stop.year);
    select(null);
    flyTo({ center: stop.center, zoom: stop.zoom, highlight: stop.state ?? null });
  }, [stop]);

  if (!stop) return null;
  const isLast = index === journey.stops.length - 1;
  const leave = () => useAtlas.getState().startJourney(null);

  return (
    <aside className={styles.card} aria-label={journey.title}>
      <p className={styles.progress}>
        {journey.title}
        <span>
          {index + 1} of {journey.stops.length}
        </span>
      </p>
      <div aria-live="polite">
        <h2>{stop.title}</h2>
        <p className={styles.when}>{formatYear(stop.year)}</p>
        <p>{stop.text}</p>
      </div>
      <div className={styles.controls}>
        <button type="button" onClick={() => setIndex(index - 1)} disabled={index === 0}>
          Back
        </button>
        <button type="button" data-primary onClick={isLast ? leave : () => setIndex(index + 1)}>
          {isLast ? 'Explore on your own' : 'Next'}
        </button>
        {!isLast && (
          <button type="button" onClick={leave}>
            Leave
          </button>
        )}
      </div>
    </aside>
  );
}
