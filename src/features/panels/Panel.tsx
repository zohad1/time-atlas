import type { ReactNode } from 'react';
import { useAtlas } from '../atlas/store';
import styles from './Panel.module.css';
import { PlacePanel } from './PlacePanel';
import { StatePanel } from './StatePanel';

/** Shows whatever is selected on the globe. */
export function Panel() {
  const selection = useAtlas((state) => state.selection);
  if (!selection) return null;
  return selection.kind === 'place' ? (
    <PlacePanel key={`${selection.place.lat},${selection.place.lng}`} place={selection.place} />
  ) : (
    <StatePanel key={selection.id} id={selection.id} />
  );
}

export function PanelFrame({ title, children }: { title: string; children: ReactNode }) {
  const select = useAtlas((state) => state.select);
  return (
    <aside className={styles.panel} aria-label={title}>
      <button
        type="button"
        className={styles.close}
        onClick={() => select(null)}
        aria-label="Close"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </button>
      {children}
    </aside>
  );
}
