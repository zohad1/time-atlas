'use client';

import dynamic from 'next/dynamic';
import { type CSSProperties, useEffect } from 'react';
import { eraName, wallColour } from '@/shared/eras';
import { About } from '../about/About';
import { JourneyCard } from '../journeys/JourneyCard';
import { JOURNEYS } from '../journeys/journeys';
import { Panel } from '../panels/Panel';
import { Search } from '../search/Search';
import { Timeline } from '../timeline/Timeline';
import styles from './Atlas.module.css';
import { useAtlas } from './store';
import { syncWithUrl } from './urlState';
import { usePlayback } from './usePlayback';

// The map library needs a browser, so it is not rendered on the server.
const Globe = dynamic(() => import('../globe/Globe'), { ssr: false });

export function Atlas() {
  const year = useAtlas((state) => state.year);
  const journeyId = useAtlas((state) => state.journeyId);
  const hasPanel = useAtlas((state) => state.selection !== null || state.journeyId !== null);
  const journey = JOURNEYS.find(({ id }) => id === journeyId);

  useEffect(() => syncWithUrl(), []);
  usePlayback();

  return (
    <main
      className={styles.atlas}
      style={{ '--wall': wallColour(year) } as CSSProperties}
      data-panel={hasPanel || undefined}
    >
      <Globe />
      <header className={styles.header}>
        <h1 className={styles.wordmark}>Time Atlas</h1>
        <Search />
        <nav className={styles.nav}>
          <About />
        </nav>
      </header>
      <div className={styles.now}>
        <Year year={year} />
        <p className={styles.era}>{eraName(year)}</p>
        {!hasPanel && <Journeys />}
      </div>
      <div className={styles.side}>
        {journey ? <JourneyCard key={journey.id} journey={journey} /> : <Panel />}
      </div>
      <div className={styles.foot}>
        <Timeline />
        <p className={styles.credits}>
          Borders:{' '}
          <a href="https://github.com/Seshat-Global-History-Databank/cliopatria">
            Cliopatria, Seshat Databank
          </a>{' '}
          (CC BY 4.0), simplified. Relief: Natural Earth.
        </p>
      </div>
    </main>
  );
}

function Year({ year }: { year: number }) {
  return (
    <p className={styles.year} data-testid="year">
      {Math.abs(year)}
      <small>{year < 0 ? 'BCE' : 'CE'}</small>
    </p>
  );
}

function Journeys() {
  const startJourney = useAtlas((state) => state.startJourney);
  return (
    <div className={styles.journeys}>
      <p>Follow a story</p>
      <ul>
        {JOURNEYS.map(({ id, title }) => (
          <li key={id}>
            <button type="button" onClick={() => startJourney(id)}>
              {title}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
