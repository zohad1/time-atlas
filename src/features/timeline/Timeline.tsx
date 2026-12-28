'use client';

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { Reign, RulersResponse } from '@/shared/api';
import { positionToYear, yearToPosition } from '@/shared/timeScale';
import type { TimelineData } from '@/shared/types';
import { addYears, FIRST_YEAR, formatYear, LAST_YEAR } from '@/shared/year';
import { useAtlas } from '../atlas/store';
import { rulersUrl } from '../atlas/urls';
import { useResource } from '../atlas/useResource';
import { drawReigns, drawStream, prepareCanvas, type Size } from './draw';
import styles from './Timeline.module.css';

const TICKS = [-3000, -1000, 1, 500, 1000, 1500, 1600, 1700, 1800, 1900, 2000];
const TICKS_ON_SMALL_SCREENS = new Set([-3000, 1, 1000, 1500, 1800, 2000]);

const KEY_STEPS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
  PageDown: -100,
  PageUp: 100,
};

export function Timeline() {
  const year = useAtlas((state) => state.year);
  const isPlaying = useAtlas((state) => state.isPlaying);
  const setYear = useAtlas((state) => state.setYear);
  const setPlaying = useAtlas((state) => state.setPlaying);
  const place = useAtlas((state) =>
    state.selection?.kind === 'place' ? state.selection.place : null,
  );

  const stream = useResource<TimelineData>('/data/v1/timeline.json');
  const rulers = useResource<RulersResponse>(place && rulersUrl(place));
  const reigns = place ? rulers.data?.reigns : undefined;

  const track = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const positionOf = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setPlaying(false);
    setYear(positionToYear(positionOf(event)));
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const position = positionOf(event);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) setYear(positionToYear(position));
    setHover(event.pointerType === 'mouse' ? position : null);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    let next: number | undefined;
    const step = KEY_STEPS[event.key];
    if (step) next = addYears(year, event.shiftKey ? step * 10 : step);
    else if (event.key === 'Home') next = FIRST_YEAR;
    else if (event.key === 'End') next = LAST_YEAR;
    if (next === undefined) return;
    event.preventDefault();
    setPlaying(false);
    setYear(next);
  };

  return (
    <section
      className={styles.timeline}
      style={{ '--position': yearToPosition(year) } as CSSProperties}
      aria-label="Timeline"
    >
      <button
        type="button"
        className={styles.play}
        onClick={() => setPlaying(!isPlaying)}
        aria-label={isPlaying ? 'Pause' : 'Play through time'}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path
            d={isPlaying ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 4.5v15l12-7.5z'}
            fill="currentColor"
          />
        </svg>
      </button>
      <div
        ref={track}
        className={styles.track}
        role="slider"
        tabIndex={0}
        aria-label="Year"
        aria-valuemin={FIRST_YEAR}
        aria-valuemax={LAST_YEAR}
        aria-valuenow={year}
        aria-valuetext={formatYear(year)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHover(null)}
        onKeyDown={onKeyDown}
      >
        <Chart track={track} stream={stream.data} reigns={reigns} />
        <div className={styles.head} />
        {hover !== null && (
          <span className={styles.hover} style={{ '--at': hover } as CSSProperties}>
            {formatYear(positionToYear(hover))}
          </span>
        )}
        <div className={styles.ticks} aria-hidden="true">
          {TICKS.map((tick) => (
            <span
              key={tick}
              className={TICKS_ON_SMALL_SCREENS.has(tick) ? undefined : styles.minor}
              style={{ '--at': yearToPosition(tick) } as CSSProperties}
            >
              {tick < 0 ? `${-tick} BCE` : tick}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

interface ChartProps {
  track: React.RefObject<HTMLDivElement | null>;
  stream: TimelineData | undefined;
  reigns: Reign[] | undefined;
}

/**
 * Children of a slider are ignored by screen readers, so the canvases need no labels.
 * Two copies of the chart: a faded one for the future and a bright one cut off at the current year.
 */
function Chart({ track, stream, reigns }: ChartProps) {
  const faded = useRef<HTMLCanvasElement>(null);
  const bright = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<Size | null>(null);

  useEffect(() => {
    if (!track.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(track.current);
    return () => observer.disconnect();
  }, [track]);

  useEffect(() => {
    if (!size) return;
    let isCurrent = true;
    const draw = () => {
      for (const canvas of [faded.current, bright.current]) {
        const context = canvas && isCurrent && prepareCanvas(canvas, size);
        if (!context) continue;
        if (reigns) drawReigns(context, reigns, size);
        else if (stream) drawStream(context, stream, size);
      }
    };
    draw();
    // Canvas text does not update by itself when the web font arrives.
    document.fonts.load('14px Forum').then(draw, () => {});
    return () => {
      isCurrent = false;
    };
  }, [size, stream, reigns]);

  return (
    <>
      <canvas ref={faded} className={styles.faded} />
      <canvas ref={bright} className={styles.bright} />
    </>
  );
}
