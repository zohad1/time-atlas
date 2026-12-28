import { useEffect, useRef } from 'react';
import type { Reign, RulersResponse } from '@/shared/api';
import { pigmentHex } from '@/shared/pigments';
import { formatRange, yearsInclusive } from '@/shared/year';
import { type Place, useAtlas } from '../atlas/store';
import { rulersUrl } from '../atlas/urls';
import { useResource } from '../atlas/useResource';
import { PanelFrame } from './Panel';
import styles from './Panel.module.css';
import { ShareButton } from './ShareButton';

/** Everyone who ruled one place. */
export function PlacePanel({ place }: { place: Place }) {
  const { status, data } = useResource<RulersResponse>(rulersUrl(place));
  const title = placeName(place, data);

  return (
    <PanelFrame title={title}>
      <h2 className={styles.title}>{title}</h2>
      {status === 'loading' && <p className={styles.lead}>Looking through 5,000 years…</p>}
      {status === 'failed' && (
        <p className={styles.lead}>
          The list of rulers did not load. Check your connection and click the place again.
        </p>
      )}
      {data && <p className={styles.lead}>{summary(data.reigns)}</p>}
      {data && data.reigns.length > 0 && (
        <>
          <ReignList reigns={data.reigns} />
          <ShareButton label="Copy link to this place" />
          <p className={styles.note}>
            Borders are historians’ estimates. Dates near a frontier can be off by decades.
          </p>
        </>
      )}
    </PanelFrame>
  );
}

function ReignList({ reigns }: { reigns: Reign[] }) {
  const year = useAtlas((state) => state.year);
  const setYear = useAtlas((state) => state.setYear);
  const select = useAtlas((state) => state.select);
  const list = useRef<HTMLOListElement>(null);
  const current = reigns.findIndex((reign) => reign.from <= year && reign.to >= year);

  useEffect(() => {
    const item = list.current?.children[current];
    if (!(item instanceof HTMLElement) || !list.current) return;
    // Scrolls only this list. scrollIntoView would also move the page on phones.
    const top = item.offsetTop - list.current.clientHeight / 2 + item.clientHeight / 2;
    list.current.scrollTo({ top, behavior: 'smooth' });
  }, [current]);

  return (
    <ol ref={list} className={styles.reigns}>
      {reigns.map((reign, index) => (
        <li key={`${reign.id} ${reign.from}`} data-current={index === current || undefined}>
          <button type="button" className={styles.reign} onClick={() => setYear(reign.from)}>
            <span className={styles.swatch} style={{ background: pigmentHex(reign.pigment) }} />
            <span className={styles.ruler}>{reign.name}</span>
            <span className={styles.years}>{formatRange(reign.from, reign.to)}</span>
          </button>
          {index === current && (
            <button
              type="button"
              className={styles.more}
              onClick={() => select({ kind: 'state', id: reign.id })}
            >
              About this state
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}

function placeName(place: Place, data: RulersResponse | undefined): string {
  if (place.name) return place.name;
  const city = data?.nearestCity;
  if (city) return city.km <= 25 ? city.name : `Near ${city.name}`;
  const { lat, lng } = place;
  return `${Math.abs(lat).toFixed(1)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lng).toFixed(1)}° ${lng < 0 ? 'W' : 'E'}`;
}

export function summary(reigns: Reign[]): string {
  const first = reigns[0];
  const last = reigns.at(-1);
  if (!first || !last) {
    return 'No recorded state ever held this place. People may well have lived here.';
  }
  const states = new Set(reigns.map((reign) => reign.id)).size;
  const span = yearsInclusive(first.from, last.to).toLocaleString('en');
  return `${states} ${states === 1 ? 'state' : 'states'} in ${span} years`;
}
