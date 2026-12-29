import { randomUUID } from 'node:crypto';
import amqp, { type ChannelModel, type ConfirmChannel } from 'amqplib';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { config } from '../../src/config.js';
import { EXCHANGE, onCallFinished, publishCallFinished, type CallFinished } from '../../src/messaging/call-finished.js';
import { waitFor } from '../support/infra.js';

const answered: CallFinished = { callId: '1', status: 'answered' };
const failed: CallFinished = { callId: '2', status: 'failed' };

let connection: ChannelModel;
let channel: ConfirmChannel;
let queues: string[];

/** Um nome novo por teste, apagado no fim. / A new name per test, deleted at the end. */
function queueName(name: string): string {
  const queue = `test.${name}.${randomUUID()}`;
  queues.push(queue);
  return queue;
}

beforeAll(async () => {
  try {
    connection = await amqp.connect(config.rabbitUrl);
  } catch {
    throw new Error('RabbitMQ: npm run infra:extras');
  }
});
beforeEach(async () => {
  queues = [];
  channel = await connection.createConfirmChannel();
});
afterEach(async () => {
  await channel.close().catch(() => {});
  const cleaner = await connection.createChannel();
  for (const queue of queues) {
    await cleaner.deleteQueue(queue);
    await cleaner.deleteQueue(`${queue}.dead`);
  }
  await cleaner.close();
});
afterAll(() => connection?.close());

describe('B one event, many readers', () => {
  it('cada fila recebe a sua cópia, conforme o que pediu | each queue gets its own copy, filtered by its pattern', async () => {
    const billing: string[] = [];
    const reports: string[] = [];
    await onCallFinished(channel, {
      queue: queueName('billing'),
      pattern: 'call.answered',
      handler: async (e) => void billing.push(e.callId),
    });
    await onCallFinished(channel, {
      queue: queueName('reports'),
      pattern: 'call.*',
      handler: async (e) => void reports.push(e.callId),
    });

    await publishCallFinished(channel, answered);
    await publishCallFinished(channel, failed);

    await waitFor(() => reports.length === 2 && billing.length === 1);
    expect(billing).toEqual(['1']);
    expect(reports.sort()).toEqual(['1', '2']);
  });

  it('a mensagem que falha vai para a fila de falhas, e a próxima é lida | a message that fails goes to the dead queue, and the next one is still read', async () => {
    const queue = queueName('fragile');
    const read: string[] = [];
    await onCallFinished(channel, {
      queue,
      pattern: 'call.*',
      handler: async (e) => {
        if (e.callId === '1') throw new Error('bug');
        read.push(e.callId);
      },
    });

    await publishCallFinished(channel, answered);
    await publishCallFinished(channel, failed);

    await waitFor(() => read.length === 1);
    await waitFor(async () => (await channel.checkQueue(`${queue}.dead`)).messageCount === 1);
  });

  it('entrega de novo quando o leitor morre antes do ack | delivers again when a reader dies before the ack', async () => {
    const queue = queueName('crash');
    const doomed = await connection.createConfirmChannel();
    let started = false;
    await onCallFinished(doomed, {
      queue,
      pattern: 'call.*',
      handler: () => {
        started = true;
        return new Promise(() => {}); // nunca termina, então nunca dá ack / never finishes, so no ack
      },
    });
    await publishCallFinished(channel, answered);
    await waitFor(() => started);
    await doomed.close(); // o "processo" morre / the "process" dies

    const second: string[] = [];
    await onCallFinished(channel, {
      queue,
      pattern: 'call.*',
      handler: async (e) => void second.push(e.callId),
    });
    await waitFor(() => second.length === 1);
    expect(second).toEqual(['1']);
  });

  it('marca a mensagem como persistente, com o id da chamada | marks messages as persistent, with the call id as message id', async () => {
    const queue = queueName('raw');
    await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
    await channel.assertQueue(queue);
    await channel.bindQueue(queue, EXCHANGE, 'call.*');

    await publishCallFinished(channel, answered);

    const message = await channel.get(queue, { noAck: true });
    expect(message && message.properties).toMatchObject({ deliveryMode: 2, messageId: '1' });
  });
});
