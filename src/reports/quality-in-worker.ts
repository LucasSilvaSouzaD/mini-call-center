
import { Worker } from 'worker_threads';
import type { analyzeQuality } from './call-quality.mjs';

export type QualityReport = ReturnType<typeof analyzeQuality>;

export function analyzeQualityInWorker(calls: number): Promise<QualityReport> {
  const worker = new Worker(
    new URL('./quality-worker.mjs', import.meta.url),
    { workerData: { calls } }
  );

  return new Promise((resolve, reject) => {
    let receivedMessage = false;

    worker.on('message', (report: QualityReport) => {
      receivedMessage = true;
      resolve(report);
    });

    worker.on('error', (error) => {
      reject(error);
    });

    worker.on('exit', (code) => {
      if (!receivedMessage) {
        reject(
          new Error(`Worker exited without response. Exit code: ${code}`)
        );
      }
    });
  });
}
