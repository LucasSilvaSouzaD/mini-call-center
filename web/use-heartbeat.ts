import { useEffect, useState } from 'react';

const SAMPLES = 40;

/**
 * Pergunta "está viva?" à API sem parar e guarda quantos ms cada resposta levou.
 * Keeps asking the API "are you alive?" and stores how many ms each answer took.
 */
export function useHeartbeat(): number[] {
  const [waits, setWaits] = useState<number[]>([]);

  useEffect(() => {
    let stopped = false;
    async function beat() {
      while (!stopped) {
        const start = performance.now();
        await fetch('/health').catch(() => {});
        const ms = Math.round(performance.now() - start);
        if (!stopped) setWaits((old) => [...old, ms].slice(-SAMPLES));
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    void beat();
    return () => {
      stopped = true;
    };
  }, []);

  return waits;
}
