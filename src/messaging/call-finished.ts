import type { ConfirmChannel } from 'amqplib';

export const EXCHANGE = 'calls';

export interface CallFinished {
  callId: string;
  status: 'answered' | 'failed';
}

/**
 * EXTRA B: avise que a chamada terminou. Cobrança e relatórios querem saber, e quem avisa
 * não precisa conhecer nenhum dos dois.
 *   1. assertExchange(EXCHANGE, 'topic', { durable: true })
 *   2. publish com a chave `call.answered` ou `call.failed`, o evento em JSON e as opções
 *      { persistent: true, messageId: callId }
 *   3. await channel.waitForConfirms(): agora você sabe que o RabbitMQ recebeu
 *
 * EXTRA B: announce that the call finished. Billing and reports want to know, and the
 * publisher does not need to know either of them.
 *   1. assertExchange(EXCHANGE, 'topic', { durable: true })
 *   2. publish with the key `call.answered` or `call.failed`, the event as JSON and the
 *      options { persistent: true, messageId: callId }
 *   3. await channel.waitForConfirms(): now you know RabbitMQ received it
 */
export async function publishCallFinished(channel: ConfirmChannel, event: CallFinished): Promise<void> {
  throw new Error('TODO B');
}

export interface Subscription {
  queue: string;
  /** 'call.*' = tudo / everything · 'call.failed' = só falhas / failures only */
  pattern: string;
  handler: (event: CallFinished) => Promise<void>;
}

/**
 * EXTRA B: escute com a SUA fila.
 *   1. assertExchange de novo, e uma fila durável `${queue}.dead`
 *   2. a sua `queue`, durável; o que ela rejeitar vai para a fila de falhas:
 *        { durable: true, deadLetterExchange: '', deadLetterRoutingKey: `${queue}.dead` }
 *   3. bindQueue(queue, EXCHANGE, pattern) e prefetch(10)
 *   4. consume: ack só DEPOIS do handler. Se falhar: nack(message, false, false)
 *
 * EXTRA B: listen with your OWN queue.
 *   1. assertExchange again, and a durable queue `${queue}.dead`
 *   2. your `queue`, durable; what it rejects goes to the dead queue (options above)
 *   3. bindQueue(queue, EXCHANGE, pattern) and prefetch(10)
 *   4. consume: ack only AFTER the handler. If it fails: nack(message, false, false)
 */
export async function onCallFinished(channel: ConfirmChannel, options: Subscription): Promise<void> {
  throw new Error('TODO B');
}
