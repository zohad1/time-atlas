import type { MouseEvent } from 'react';
import type { StateResponse } from '@/shared/api';
import { pigmentHex } from '@/shared/pigments';
import { formatYear } from '@/shared/year';
import styles from './Panel.module.css';

const WIDTH = 320;
const HEIGHT = 84;

interface Props {
  state: StateResponse;
  year: number;
  onPick: (year: number) => void;
}

/** The territory of a state over its life. Click to travel to that moment. */
export function AreaChart({ state, year, onPick }: Props) {
  const length = state.to - state.from + 1;
  const x = (value: number) => ((value - state.from) / length) * WIDTH;
  const y = (area: number) => HEIGHT - (area / state.peak.area) * (HEIGHT - 6);

  // Steps, not slopes: the data says when borders changed, not how gradually.
  const steps = state.spans.map(
    ({ from, to, area }) =>
      `M${x(from)} ${HEIGHT}V${y(area)}H${Math.min(WIDTH, x(to + 1))}V${HEIGHT}Z`,
  );
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onPick(state.from + ((event.clientX - box.left) / box.width) * length);
  };

  return (
    <figure className={styles.chart}>
      {/* The timeline offers the same movement to keyboard users. */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: extra mouse shortcut, see above */}
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Territory over time, largest in ${formatYear(state.peak.year)}`}
        onClick={pick}
      >
        <path d={steps.join('')} fill={pigmentHex(state.pigment)} />
        {year >= state.from && year <= state.to && (
          <path
            d={`M${x(year)} 0V${HEIGHT}`}
            stroke="#1d1712"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>
      <figcaption>
        <span>{formatYear(state.from)}</span>
        <span>{formatYear(state.to)}</span>
      </figcaption>
    </figure>
  );
}
