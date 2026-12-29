import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Router } from 'express';
import type { StatusSummary } from '../calls-api.js';
import type { AgentWorkload, RecentCall } from '../infra/call-queries.js';

/** O que o painel do gerente pode perguntar. / What the manager's dashboard can ask. */
export interface Reports {
  summary(): Promise<StatusSummary>;
  recent(limit: number): Promise<RecentCall[]>;
  agents(): Promise<AgentWorkload[]>;
  byNumber(number: string): Promise<RecentCall[]>;
  exportCsv(): AsyncIterable<string>;
}

export function reportRoutes(reports: Reports): Router {
  const router = Router();

  router.get('/summary', async (_req, res) => {
    res.json(await reports.summary());
  });

  router.get('/recent', async (_req, res) => {
    res.json(await reports.recent(20));
  });

  router.get('/agents', async (_req, res) => {
    res.json(await reports.agents());
  });

  // /reports/by-number?to=+5511999990000  (o + vira %2B na URL / + becomes %2B in the URL)
  router.get('/by-number', async (req, res) => {
    res.json(await reports.byNumber(String(req.query.to ?? '')));
  });

  // O arquivo sai em pedaços enquanto o banco lê. pipeline cuida do backpressure e
  // para tudo se o cliente fechar a página.
  // The file leaves in pieces while the database reads. pipeline handles backpressure
  // and stops everything if the customer closes the page.
  router.get('/calls.csv', async (_req, res) => {
    res.type('text/csv').attachment('calls.csv');
    try {
      await pipeline(Readable.from(reports.exportCsv()), res);
    } catch (error) {
      // O 200 já foi enviado: só resta cortar a conexão. / The 200 was already sent.
      console.error('Export failed', (error as Error).message);
      res.destroy();
    }
  });

  return router;
}
