// Este arquivo roda em OUTRA thread. / This file runs in ANOTHER thread.

import { analyzeQuality } from './call-quality.mjs';
import { parentPort, workerData } from 'node:worker_threads';

// Executa a análise usando os dados recebidos
const report = analyzeQuality(workerData.calls);

// Envia o resultado para a thread principal
parentPort.postMessage(report);
