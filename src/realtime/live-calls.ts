import type { Server } from 'node:http';
import type { Redis } from 'ioredis';
import type { CallEvent } from '../domain/call-events.js';

export const LIVE_PATH = '/live';
export const CHANNEL = 'call-events';

/**
 * EXTRA A.1: o painel ao vivo. Envia cada evento a todos os navegadores ligados em /live.
 *   constructor  new WebSocketServer({ server, path: LIVE_PATH }), da biblioteca 'ws'
 *   broadcast    JSON.stringify uma vez e envie a cada cliente com readyState OPEN:
 *                alguém pode estar fechando a aba neste momento
 *   close        derrube os clientes (terminate) e feche o servidor
 *
 * EXTRA A.1: the live dashboard. Sends each event to every browser connected to /live.
 *   constructor  new WebSocketServer({ server, path: LIVE_PATH }), from the 'ws' library
 *   broadcast    JSON.stringify once and send it to each client whose readyState is OPEN:
 *                someone may be closing the tab right now
 *   close        disconnect the clients (terminate) and close the server
 */
export class LiveCalls {
  constructor(server: Server) {
    throw new Error('TODO A.1');
  }

  broadcast(event: CallEvent): void {
    throw new Error('TODO A.1');
  }

  async close(): Promise<void> {
    throw new Error('TODO A.1');
  }
}

/**
 * EXTRA A.2: o discador é OUTRO processo e não consegue chamar broadcast(). O Redis
 * Pub/Sub leva o evento dele até o servidor do painel.
 *
 * EXTRA A.2: the dialer is ANOTHER process and cannot call broadcast(). Redis Pub/Sub
 * takes the event from it to the dashboard server.
 */
export async function publishCallEvent(redis: Redis, event: CallEvent): Promise<void> {
  throw new Error('TODO A.2');
}

/**
 * `subscriber` é uma conexão só para isso: inscrita, ela não roda outros comandos.
 * `subscriber` is a connection just for this: once subscribed, it runs no other commands.
 */
export async function onCallEvent(
  subscriber: Redis,
  listener: (event: CallEvent) => void,
): Promise<void> {
  throw new Error('TODO A.2');
}
