import { useRef } from 'react';
import styles from './About.module.css';

/** Where the data comes from and how far to trust it. */
export function About() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}>
        About the data
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="about-title"
        // A click on the dialog element itself is a click on the backdrop.
        onClick={(event) => event.target === dialog.current && dialog.current.close()}
        onKeyDown={(event) => event.key === 'Escape' && dialog.current?.close()}
      >
        <div className={styles.content}>
          <h2 id="about-title">How far to trust this map</h2>
          <p>
            Old borders are educated guesses. Early states had zones of influence, not lines on the
            ground, and historians disagree about names, dates and extent. This atlas shows one
            careful version, not the only one.
          </p>
          <p>
            Land without colour was not empty. It means the dataset has no recorded state there.
            Present-day borders follow the dataset and take no side in any dispute.
          </p>
          <h3>Sources</h3>
          <ul>
            <li>
              Borders:{' '}
              <a href="https://github.com/Seshat-Global-History-Databank/cliopatria">Cliopatria</a>{' '}
              by the Seshat Global History Databank, CC BY 4.0. Simplified, with{' '}
              <a href="https://github.com/zohad1/time-atlas/blob/main/docs/data.md">
                documented corrections
              </a>
              .
            </li>
            <li>
              Relief and cities: <a href="https://www.naturalearthdata.com/">Natural Earth</a>,
              public domain.
            </li>
            <li>
              Descriptions: Wikipedia, CC BY-SA 4.0. Loaded from Wikipedia when you open a state.
            </li>
          </ul>
          <h3>For developers</h3>
          <p>
            The code is <a href="https://github.com/zohad1/time-atlas">on GitHub</a>, and the{' '}
            <a href="/api/v1/openapi">API</a> is open.
          </p>
          <button type="button" onClick={() => dialog.current?.close()}>
            Back to the globe
          </button>
        </div>
      </dialog>
    </>
  );
}
