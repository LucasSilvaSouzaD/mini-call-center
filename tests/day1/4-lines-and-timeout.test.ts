import { setTimeout as sleep } from 'node:timers/promises';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runWithLines } from '../../src/campaigns/run-with-lines.js';
import { withTimeout } from '../../src/dialer/with-timeout.js';

describe('1.4 runWithLines', () => {
  it('devolve os resultados na ordem da lista | keeps the results in the order of the input', async () => {
    const result = await runWithLines([30, 5, 15], 3, async (ms) => {
      await sleep(ms);
      return `waited ${ms}`;
    });
    expect(result).toEqual(['waited 30', 'waited 5', 'waited 15']);
  });

  it('usa todas as linhas, e nunca mais que o limite | uses all the lines available, and never more than the limit', async () => {
    let active = 0;
    let peak = 0;
    await runWithLines([...Array(12).keys()], 4, async () => {
      peak = Math.max(peak, ++active);
      await sleep(5);
      active--;
    });
    expect(peak).toBe(4);
  });

  it('linha livre já pega a próxima chamada, sem esperar o grupo | starts the next item as soon as one line is free (no fixed batches)', async () => {
    const started: string[] = [];
    let releaseSlow = () => {};
    const slow = new Promise<void>((resolve) => (releaseSlow = resolve));

    const all = runWithLines(['slow', 'a', 'b', 'c'], 2, async (name) => {
      started.push(name);
      if (name === 'slow') await slow;
    });
    await sleep(20);
    const beforeSlowFinished = [...started];
    releaseSlow();
    await all;

    expect(beforeSlowFinished).toEqual(['slow', 'a', 'b', 'c']);
  });

  it('rejeita no erro e não começa chamadas novas | rejects on an error and stops starting new items', async () => {
    const started: number[] = [];
    const run = runWithLines([1, 2, 3, 4, 5, 6], 2, async (n) => {
      started.push(n);
      await sleep(5);
      if (n === 1) throw new Error('trunk down');
    });
    await expect(run).rejects.toThrow('trunk down');
    await sleep(40);
    expect(started.length).toBeLessThan(6);
  });

  it('aceita lista vazia e recusa número de linhas inválido | handles an empty list and refuses an invalid limit', async () => {
    expect(await runWithLines([], 3, async (x) => x)).toEqual([]);
    await expect(runWithLines([1], 0, async (x) => x)).rejects.toThrow();
  });
});

describe('1.4 withTimeout', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('devolve a resposta quando chega a tempo | returns the value when it arrives in time', async () => {
    expect(await withTimeout(Promise.resolve('answered'), 50)).toBe('answered');
  });

  it('rejeita quando demora demais | rejects when it takes too long', async () => {
    await expect(withTimeout(new Promise(() => {}), 10)).rejects.toThrow(/timed out/i);
  });

  it('mantém o erro original | keeps the original error', async () => {
    await expect(withTimeout(Promise.reject(new Error('busy')), 50)).rejects.toThrow('busy');
  });

  it('não deixa o timer ligado depois de terminar | does not leave the timer running after it finishes', async () => {
    vi.useFakeTimers();
    await withTimeout(Promise.resolve(1), 60_000);
    expect(vi.getTimerCount()).toBe(0);
  });
});
