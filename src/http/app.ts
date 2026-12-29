import express, { type ErrorRequestHandler, type Express } from 'express';
import { importCsv } from '../campaigns/import-csv.js';
import { runWithLines } from '../campaigns/run-with-lines.js';
import type { CallsApi } from '../calls-api.js';
import { ValidationError } from '../errors.js';
import { analyzeQuality } from '../reports/call-quality.mjs';
import { reportRoutes, type Reports } from './report-routes.js';

export interface AppDeps {
  calls: CallsApi;
  /** Só existe com banco. / Only exists with a database. */
  reports?: Reports;
}

// Sem limite, uma única requisição derrubaria o servidor.
// Without a limit, a single request would take the server down.
const MAX_CALLS = 1_000_000;

function parseCalls(value: unknown): number {
  const calls = Number(value);
  if (typeof value !== 'string' || !Number.isInteger(calls) || calls < 1 || calls > MAX_CALLS) {
    throw new ValidationError(`"calls" precisa ser um inteiro de 1 a ${MAX_CALLS}`);
  }
  return calls;
}

/**
 * As rotas HTTP. O app RECEBE o que precisa em vez de criar: assim o teste passa uma
 * versão falsa, e trocar a memória pelo PostgreSQL não muda nada aqui.
 *
 * The HTTP routes. The app RECEIVES what it needs instead of creating it: a test can
 * pass a fake, and replacing memory with PostgreSQL changes nothing here.
 */
export function createApp(deps: AppDeps): Express {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/calls', async (req, res) => {
    const { from, to } = req.body ?? {};
    const call = await deps.calls.create({from, to})

    res.status(201).location(`/calls/${call.id}`).json(call);
  })

  app.get('/calls/:id', async (req, res) => {
    const { id } = req.params ?? {}

    const call = await deps.calls.findById(id)

    if (!call) return res.status(404).json({error: 'Chamada não encontrada!'})
    
    res.status(200).json(call)
  })

  // Uma campanha: o corpo é um CSV, uma linha "origem,destino" por chamada.
  // A campaign: the body is a CSV, one "from,to" line per call.
  app.post('/campaigns', async (req, res) => {
    const result = await importCsv(req, 100, async (batch) => {
      await runWithLines(batch, 10, (call) => deps.calls.create(call));
    });
    res.status(201).json(result);
  });

  // A conta direto na rota, só para comparar no demo:block.
  // The calculation right in the route, only to compare in demo:block.
  app.get('/reports/quality-blocking', (req, res) => {
    res.json(analyzeQuality(parseCalls(req.query.calls)));
  });

  // É async, então não trava as outras requisições.
  // It is async, so it does not block the other requests.
  async function qualityReport(calls: number) {
    return analyzeQuality(calls);
  }

  app.get('/reports/quality', async (req, res) => {
    const report = await qualityReport(parseCalls(req.query.calls));
    res.json(report);
  });

  if (deps.reports) app.use('/reports', reportRoutes(deps.reports));

  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ValidationError) {
      // quem chamou mandou dados errados
      res.status(400).json({ error: error.message });
    } else if (error?.type === 'entity.parse.failed') {
      // o JSON veio quebrado: também é culpa de quem chamou
      res.status(400).json({ error: 'JSON inválido' });
    } else {
      // erro nosso
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
  app.use(onError);

  return app;
}
