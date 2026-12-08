import { File } from 'expo-file-system';
import { useEffect, useState } from 'react';

import { waveformPeaks } from './peaks';

/** Peaks per file (takes never change once written, and every take has its own name). */
const cache = new Map<string, number[]>();

/** The real waveform of a WAV on disk, in `buckets` bars; null while loading or if unreadable. */
export function useWavePeaks(uri: string | null, buckets: number): number[] | null {
  const key = uri ? `${uri}#${buckets}` : null;
  const [loaded, setLoaded] = useState<{ key: string; peaks: number[] } | null>(null);

  useEffect(() => {
    if (!uri || !key || cache.has(key)) return;
    let live = true;
    new File(uri)
      .bytes()
      .then((bytes) => {
        const result = waveformPeaks(bytes, buckets);
        cache.set(key, result);
        if (live) setLoaded({ key, peaks: result });
      })
      .catch(() => {
        // Unreadable file stays null. A failure is not cached, so a later visit can retry.
      });
    return () => {
      live = false;
    };
  }, [uri, key, buckets]);

  if (!key) return null;
  return cache.get(key) ?? (loaded?.key === key ? loaded.peaks : null);
}
