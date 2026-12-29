import type { ConfirmChannel } from 'amqplib';

export const EXCHANGE = 'calls';

export interface CallFinished {
  callId: string;
  status: 'answered' | 'failed';
}

/** Avisa que a chamada acabou. / Announces that the call ended. */
export async function publishCallFinished(channel: ConfirmChannel, event: CallFinished): Promise<void> {
  await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
  channel.publish(EXCHANGE, `call.${event.status}`, Buffer.from(JSON.stringify(event)), {
    persistent: true,
    contentType: 'application/json',
    messageId: event.callId,
  });
  await channel.waitForConfirms();
}

export interface Subscription {
  queue: string;
  /** 'call.*' = tudo / everything · 'call.failed' = só falhas / failures only */
  pattern: string;
  handler: (event: CallFinished) => Promise<void>;
}

/** Um sistema interessado, com a própria fila. / One interested system, with its own queue. */
export async function onCallFinished(channel: ConfirmChannel, options: Subscription): Promise<void> {
  const { queue, pattern, handler } = options;
  const dead = `${queue}.dead`;

  await channel.assertExchange(EXCHANGE, 'topic', { durable: true });
  await channel.assertQueue(dead, { durable: true });
  await channel.assertQueue(queue, { durable: true, deadLetterExchange: '', deadLetterRoutingKey: dead });
  await channel.bindQueue(queue, EXCHANGE, pattern);
  await channel.prefetch(10); // até 10 mensagens sem ack por vez / up to 10 messages without ack

  await channel.consume(queue, async (message) => {
    if (!message) return; // consumidor cancelado / consumer cancelled
    channel.ack(message);
    try {
      await handler(JSON.parse(message.content.toString()) as CallFinished);
    } catch (error) {
      console.error('Handler failed', (error as Error).message);
    }
  });
}
