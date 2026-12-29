import { Readable } from 'node:stream';
import { setTimeout as sleep } from 'node:timers/promises';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { SimpleCalls } from '../../src/application/simple-calls.js';
import type { NewCall } from '../../src/calls-api.js';
import { importCsv } from '../../src/campaigns/import-csv.js';
import { createApp } from '../../src/http/app.js';

const fromChunks = (...chunks: string[]) => Readable.from(chunks.map((c) => Buffer.from(c)));

describe('1.5 campaign', () => {
  it('grava em lotes, inclusive o último incompleto | saves in batches, including the last incomplete one', async () => {
    const batches: NewCall[][] = [];
    const result = await importCsv(
      fromChunks('1000,1101\n1000,1102\n1000,1103\n1000,1104\n1000,1105'),
      2,
      async (batch) => void batches.push([...batch]),
    );

    expect(result).toEqual({ imported: 5, rejected: 0 });
    expect(batches.map((b) => b.map((c) => c.to))).toEqual([['1101', '1102'], ['1103', '1104'], ['1105']]);
  });

  it('entende uma linha cortada entre dois pedaços | handles a line cut in half between two chunks', async () => {
    const saved: NewCall[] = [];
    await importCsv(fromChunks('1000,+5511', '99999', '0000\n10', '00,1102\n'), 10, async (batch) => {
      saved.push(...batch);
    });

    expect(saved).toEqual([
      { from: '1000', to: '+5511999990000' },
      { from: '1000', to: '1102' },
    ]);
  });

  it('conta as inválidas, ignora as vazias e aceita quebra de linha do Windows | counts invalid lines, ignores empty ones and accepts Windows line endings', async () => {
    const result = await importCsv(
      fromChunks('1000,1101\r\n\r\n1000,abc\r\nonly-one-column\r\n1000,1102\r\n'),
      10,
      async () => {},
    );
    expect(result).toEqual({ imported: 2, rejected: 2 });
  });

  it('banco lento segura a leitura (backpressure) | respects backpressure: a slow database slows down the reading', async () => {
    const totalChunks = 2_000;
    const linesPerChunk = 100;
    let produced = 0;
    function* huge() {
      for (; produced < totalChunks; produced++) {
        yield Buffer.from('1000,1101\n'.repeat(linesPerChunk));
      }
    }

    let producedAtFirstSave = -1;
    const result = await importCsv(Readable.from(huge()), 500, async () => {
      if (producedAtFirstSave !== -1) return;
      await sleep(50); // o banco está lento, a leitura tem que esperar / the reading must wait
      producedAtFirstSave = produced;
    });

    expect(result.imported).toBe(totalChunks * linesPerChunk);
    expect(producedAtFirstSave, 'leu o arquivo inteiro na memória / the whole file was read into memory').toBeLessThan(totalChunks / 2);
  });

  it('para e rejeita quando a gravação falha | stops and rejects when saving fails', async () => {
    const run = importCsv(fromChunks('1000,1101\n'), 1, async () => {
      throw new Error('database down');
    });
    await expect(run).rejects.toThrow('database down');
  });

  it('POST /campaigns cria uma chamada por linha válida | POST /campaigns creates one call per valid line', async () => {
    const calls = new SimpleCalls();
    const created: NewCall[] = [];
    const app = createApp({
      calls: {
        create: async (input) => {
          created.push(input);
          return calls.create(input);
        },
        findById: (id) => calls.findById(id),
      },
    });

    const res = await request(app)
      .post('/campaigns')
      .set('Content-Type', 'text/csv')
      .send('1000,1101\n1000,abc\n1000,1102\n');

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ imported: 2, rejected: 1 });
    expect(created.map((c) => c.to).sort()).toEqual(['1101', '1102']);
  });
});
