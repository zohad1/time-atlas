import { useEffect, useState } from 'react';
import { useAtlas } from '../atlas/store';
import { buildLink } from '../atlas/urlState';
import styles from './Panel.module.css';

export function ShareButton({ label }: { label: string }) {
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 2500);
    return () => clearTimeout(timer);
  }, [message]);

  const copy = async () => {
    const { year, selection } = useAtlas.getState();
    const link = window.location.origin + window.location.pathname + buildLink(year, selection);
    try {
      await navigator.clipboard.writeText(link);
      setMessage('Link copied');
    } catch {
      setMessage('Copy the link from the address bar');
    }
  };

  return (
    <button type="button" className={styles.share} onClick={copy}>
      <span aria-live="polite">{message || label}</span>
    </button>
  );
}
