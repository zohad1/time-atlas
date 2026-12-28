'use client';

import { type KeyboardEvent, useEffect, useId, useState } from 'react';
import type { SearchResponse, SearchResult } from '@/shared/api';
import { pigmentHex } from '@/shared/pigments';
import { formatRange } from '@/shared/year';
import { useAtlas } from '../atlas/store';
import { searchUrl } from '../atlas/urls';
import { useResource } from '../atlas/useResource';
import styles from './Search.module.css';

const MAX_LENGTH = 80;

/** Finds cities and states. Follows the ARIA combobox pattern. */
export function Search() {
  const listId = useId();
  const [text, setText] = useState('');
  const [isOpen, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const query = useDebounced(text.trim(), 140);
  const found = useResource<SearchResponse>(query ? searchUrl(query) : null);
  const results = query ? (found.data?.results ?? []) : [];
  const isListOpen = isOpen && query !== '' && found.status !== 'loading';

  const choose = (result: SearchResult) => {
    const { select, setYear, flyTo, startJourney } = useAtlas.getState();
    startJourney(null);
    if (result.kind === 'city') {
      const { name, lat, lng } = result;
      select({ kind: 'place', place: { name, lat, lng } });
      flyTo({ center: [lng, lat], zoom: 3.6 });
    } else {
      setYear(result.peakYear);
      select({ kind: 'state', id: result.id });
    }
    setText('');
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') setOpen(false);
    if (!isListOpen || results.length === 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((active + step + results.length) % results.length);
    }
    const chosen = results[active];
    if (event.key === 'Enter' && chosen) {
      event.preventDefault();
      choose(chosen);
    }
  };

  return (
    <search className={styles.search}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path
          d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Zm5 11.5 5 5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        />
      </svg>
      <input
        type="text"
        role="combobox"
        aria-label="Find a city or a state"
        aria-expanded={isListOpen}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={isListOpen && results[active] ? `${listId}-${active}` : undefined}
        placeholder="Find your city"
        autoComplete="off"
        spellCheck={false}
        maxLength={MAX_LENGTH}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      <div
        id={listId}
        role="listbox"
        aria-label="Results"
        className={styles.results}
        hidden={!isListOpen}
      >
        {results.map((result, index) => (
          <div
            key={result.kind === 'state' ? result.id : `${result.name} ${result.lat} ${result.lng}`}
            id={`${listId}-${index}`}
            role="option"
            tabIndex={-1}
            aria-selected={index === active}
            className={styles.option}
            onPointerMove={() => setActive(index)}
            // Choosing on pointer down would lose the click to the input's blur.
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => choose(result)}
            onKeyDown={onKeyDown}
          >
            <Option result={result} />
          </div>
        ))}
        {results.length === 0 && (
          <p className={styles.empty}>
            {found.status === 'failed'
              ? 'Search is not answering. Try again in a moment.'
              : `Nothing called “${query}”. Try a larger city nearby.`}
          </p>
        )}
      </div>
    </search>
  );
}

function Option({ result }: { result: SearchResult }) {
  if (result.kind === 'city') {
    return (
      <>
        <span className={styles.cityMark} />
        <span className={styles.name}>{result.name}</span>
        <span className={styles.detail}>{result.country}</span>
      </>
    );
  }
  return (
    <>
      <span className={styles.stateMark} style={{ background: pigmentHex(result.pigment) }} />
      <span className={styles.name}>{result.name}</span>
      <span className={styles.detail}>{formatRange(result.from, result.to)}</span>
    </>
  );
}

function useDebounced(value: string, delay: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
