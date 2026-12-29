import { afterEach, describe, expect, it, vi } from 'vitest';
import { withTimeout } from '../../src/dialer/with-timeout.js';

describe('4.7 withTimeout', () => {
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
