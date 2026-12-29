import type { StatusSummary } from '../calls-api.js';
import type { Reports } from '../http/report-routes.js';
import { agentWorkload, callsByNumber, recentCalls } from './call-queries.js';
import type { Queryable } from './db.js';
import { exportCalls } from './export-calls.js';

/** Junta as consultas em um objeto só, para as rotas. / Groups the queries for the routes. */
export function postgresReports(db: Queryable, summary: () => Promise<StatusSummary>): Reports {
  return {
    summary,
    recent: (limit) => recentCalls(db, limit),
    agents: () => agentWorkload(db),
    byNumber: (number) => callsByNumber(db, number),
    exportCsv: () => exportCalls(db, 10_000),
  };
}
