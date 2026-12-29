// Um evento, dois leitores independentes. / One event, two independent readers.
import { randomUUID } from 'node:crypto';
import amqp from 'amqplib';
import { config } from '../src/config.js';
import { onCallFinished, publishCallFinished } from '../src/messaging/call-finished.js';

const connection = await amqp.connect(config.rabbitUrl);
try {
  const channel = await connection.createConfirmChannel();
  await onCallFinished(channel, {
    queue: 'demo.billing',
    pattern: 'call.answered',
    handler: async (e) => console.log(`  cobrança cobra / billing charges       ${e.callId}`),
  });
  await onCallFinished(channel, {
    queue: 'demo.reports',
    pattern: 'call.*',
    handler: async (e) => console.log(`  relatório registra / reports registers ${e.callId} (${e.status})`),
  });
  for (const status of ['answered', 'failed', 'answered'] as const) {
    const callId = randomUUID().slice(0, 8);
    console.log(`publicado / published call.${status} ${callId}`);
    await publishCallFinished(channel, { callId, status });
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
} finally {
  await connection.close();
}
