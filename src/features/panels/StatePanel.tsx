import type { StateResponse } from '@/shared/api';
import { PIGMENTS, pigmentHex } from '@/shared/pigments';
import { formatRange, formatYear, yearsInclusive } from '@/shared/year';
import { useAtlas } from '../atlas/store';
import { stateUrl } from '../atlas/urls';
import { useResource } from '../atlas/useResource';
import { AreaChart } from './AreaChart';
import { PanelFrame } from './Panel';
import styles from './Panel.module.css';
import { ShareButton } from './ShareButton';

/** One state: how long it lasted, how large it grew, and what Wikipedia says about it. */
export function StatePanel({ id }: { id: string }) {
  const { status, data: state } = useResource<StateResponse>(stateUrl(id));
  const year = useAtlas((store) => store.year);
  const setYear = useAtlas((store) => store.setYear);

  if (!state) {
    return (
      <PanelFrame title="State">
        <p className={styles.lead}>
          {status === 'loading' ? 'Loading…' : 'This state did not load. Close this and try again.'}
        </p>
      </PanelFrame>
    );
  }

  const isOnMap = state.spans.some((span) => span.from <= year && span.to >= year);
  return (
    <PanelFrame title={state.name}>
      <h2 className={styles.title}>{state.name}</h2>
      <p className={styles.lead}>
        {formatRange(state.from, state.to)},{' '}
        {yearsInclusive(state.from, state.to).toLocaleString('en')} years
      </p>
      <AreaChart state={state} year={year} onPick={setYear} />
      <p className={styles.peak}>
        Largest in{' '}
        <button type="button" className={styles.inline} onClick={() => setYear(state.peak.year)}>
          {formatYear(state.peak.year)}
        </button>{' '}
        at about {formatArea(state.peak.area)}
        {!isOnMap && <>. Not on the map in {formatYear(year)}</>}
      </p>
      {state.wikipedia && <Article title={state.wikipedia} />}
      <ShareButton label="Copy link to this state" />
      <p className={styles.note}>
        <span className={styles.swatch} style={{ background: pigmentHex(state.pigment) }} />
        Painted in {PIGMENTS[state.pigment]?.name.toLowerCase()}
      </p>
    </PanelFrame>
  );
}

/** Rounded to two digits, because the borders are estimates. */
export function formatArea(km2: number): string {
  const rounded = Number(km2.toPrecision(2));
  return rounded >= 1_000_000
    ? `${rounded / 1_000_000} million km²`
    : `${rounded.toLocaleString('en')} km²`;
}

interface ArticleSummary {
  extract?: string;
  type?: string;
  thumbnail?: { source: string; width: number; height: number };
}

function Article({ title }: { title: string }) {
  const slug = encodeURIComponent(title.replaceAll(' ', '_'));
  const { data } = useResource<ArticleSummary>(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${slug}`,
  );
  const hasText = data?.extract && data.type !== 'disambiguation';
  return (
    <div className={styles.article}>
      {hasText && <p>{shorten(data.extract ?? '')}</p>}
      <a href={`https://en.wikipedia.org/wiki/${slug}`} target="_blank" rel="noreferrer">
        Read more on Wikipedia
      </a>
      {hasText && <small> Text: CC BY-SA 4.0</small>}
    </div>
  );
}

/** Whole sentences, up to roughly 320 characters. */
export function shorten(text: string): string {
  let result = '';
  for (const sentence of text.match(/[^.!?]+[.!?]+(?=\s|$)\s*|.+$/g) ?? [text]) {
    if (result && (result + sentence).length > 320) break;
    result += sentence;
  }
  return result.trim();
}
