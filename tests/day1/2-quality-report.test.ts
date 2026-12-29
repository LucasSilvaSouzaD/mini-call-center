import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { SimpleCalls } from '../../src/application/simple-calls.js';
import { createApp } from '../../src/http/app.js';
import { analyzeQuality } from '../../src/reports/call-quality.mjs';
import { analyzeQualityInWorker } from '../../src/reports/quality-in-worker.js';

// Quantas vezes um timer de 5 ms consegue rodar enquanto o trabalho acontece.
// How many times a 5 ms timer manages to run while the work happens.
async function ticksDuring(work: () => unknown): Promise<number> {
  let ticks = 0;
  const timer = setInterval(() => ticks++, 5);
  await work();
  clearInterval(timer);
  return ticks;
}

describe('1.2 quality report', () => {
  it('a API responde aos outros enquanto calcula /reports/quality | the API answers the others while it calculates /reports/quality', async () => {
    const app = createApp({ calls: new SimpleCalls() });
    const ticks = await ticksDuring(() => request(app).get('/reports/quality?calls=300000'));
    expect(ticks, 'a thread ficou presa durante a conta / the thread was stuck during the calculation').toBeGreaterThan(10);
  });

  it('dá o mesmo resultado em outra thread | gives the same result from another thread', async () => {
    expect(await analyzeQualityInWorker(1_000)).toEqual(analyzeQuality(1_000));
  });

  it('na thread principal, a API congela | on the main thread, the API freezes', async () => {
    expect(await ticksDuring(() => analyzeQuality(200_000))).toBe(0);
  });

  it('no worker, a API continua respondendo | in the worker, the API keeps answering', async () => {
    expect(await ticksDuring(() => analyzeQualityInWorker(300_000))).toBeGreaterThan(10);
  });

  it('rejeita quando o worker dá erro | rejects when the worker throws', async () => {
    await expect(analyzeQualityInWorker(-1)).rejects.toThrow('positive integer');
  });

  describe.each(['/reports/quality-blocking', '/reports/quality'])('GET %s', (route) => {
    const app = createApp({ calls: new SimpleCalls() });

    it(`GET ${route} devolve o relatório | GET ${route} returns the report`, async () => {
      const res = await request(app).get(`${route}?calls=1000`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual(analyzeQuality(1_000));
    });

    it.each(['abc', '-5', '', '999999999999'])(
      `GET ${route} responde 400 para calls="%s" | GET ${route} answers 400 for calls="%s"`,
      async (calls) => {
        expect((await request(app).get(`${route}?calls=${calls}`)).status).toBe(400);
      },
    );
  });
});
