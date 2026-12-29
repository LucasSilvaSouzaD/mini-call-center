import type { analyzeQuality } from './call-quality.mjs';

export type QualityReport = ReturnType<typeof analyzeQuality>;

/**
 * TAREFA 1.2: gere o relatório de qualidade sem travar a API.
 *   1. new Worker(new URL('./quality-worker.mjs', import.meta.url), { workerData: { calls } })
 *   2. transforme os eventos dele em uma Promise: 'message' resolve; 'error' rejeita;
 *      'exit' sem resposta também rejeita, senão quem chamou espera para sempre
 *
 * TASK 1.2: build the quality report without blocking the API.
 *   1. new Worker(new URL('./quality-worker.mjs', import.meta.url), { workerData: { calls } })
 *   2. turn its events into a Promise: 'message' resolves; 'error' rejects; 'exit'
 *      without an answer also rejects, or the caller would wait forever
 */
export function analyzeQualityInWorker(calls: number): Promise<QualityReport> {
  return Promise.reject(new Error('TODO 1.2'));
}
