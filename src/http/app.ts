import express, { type ErrorRequestHandler, type Express } from 'express';
import type { CallsApi, StatusSummary } from '../calls-api.js';
import { ValidationError } from '../errors.js';

export interface AppDeps {
  calls: CallsApi;
  /** Ignore até o Dia 4. / Ignore it until Day 4. */
  summary?: () => Promise<StatusSummary>;
}

/**
 * As rotas HTTP. O app RECEBE o que precisa em vez de criar: assim o teste passa uma
 * versão falsa, e no Dia 2 a memória vira outra coisa sem mexer aqui.
 *
 * The HTTP routes. The app RECEIVES what it needs instead of creating it: a test can
 * pass a fake, and on Day 2 the memory is replaced without touching this file.
 */
export function createApp(deps: AppDeps): Express {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // TAREFA 1.1 / TASK 1.1
  //   POST /calls        deps.calls.create  -> 201 + cabeçalho/header Location: /calls/<id>
  //   GET  /calls/:id    deps.calls.findById -> 200, ou/or 404 { error }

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
  // TAREFA 1.2 / TASK 1.2
  //   GET /reports/quality-blocking?calls=1000   analyzeQuality         (trava / blocks)
  //   GET /reports/quality?calls=1000            analyzeQualityInWorker (não trava / does not)
  //   "calls" inválido ou acima de 1.000.000 -> 400 / invalid or above 1,000,000 -> 400

  // TAREFA 1.5 / TASK 1.5
  //   POST /campaigns    corpo/body text/csv -> 201 { imported, rejected }

  // TAREFA 4.3 / TASK 4.3
  //   GET /reports/summary   deps.summary()

  // TAREFA 1.1 / TASK 1.1: o tratador de erros fica por ÚLTIMO e tem 4 parâmetros.
  // The error handler goes LAST and has 4 parameters: (error, req, res, next)
  //   ValidationError -> 400 { error: message }     JSON quebrado/broken JSON -> 400
  //   qualquer outro/anything else -> 500 { error: 'Internal server error' }
  //   No 500, nunca mostre a mensagem interna. / On a 500, never show the internal message.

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
