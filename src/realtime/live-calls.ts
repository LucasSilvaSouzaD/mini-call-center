import type { Server } from 'node:http';
import type { Redis } from 'ioredis';
import { WebSocket, WebSocketServer } from 'ws';
import type { CallEvent } from '../domain/call-events.js';

export const LIVE_PATH = '/live';
export const CHANNEL = 'call-events';

/** Todos os painéis abertos neste servidor. / Every dashboard open on this server. */
export class LiveCalls {
  private readonly sockets: WebSocketServer;

  constructor(server: Server) {
    this.sockets = new WebSocketServer({ server, path: LIVE_PATH });
    this.sockets.on('connection', (client) => {
      // Sem isto, uma conexão quebrada derrubaria o processo.
      // Without this, one broken connection would crash the process.
      client.on('error', () => client.terminate());
    });
  }

  broadcast(event: CallEvent): void {
    const message = JSON.stringify(event);
    for (const client of this.sockets.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(message);
    }
  }

  async close(): Promise<void> {
    for (const client of this.sockets.clients) client.terminate();
    await new Promise((resolve) => this.sockets.close(resolve));
  }
}

/** Conta o evento para todos os servidores. / Tells every server about the event. */
export async function publishCallEvent(redis: Redis, event: CallEvent): Promise<void> {
  await redis.lpush(CHANNEL, JSON.stringify(event));
}

/** Escuta os eventos. Precisa de uma conexão só para isso. / Listens. Needs its own connection. */
export async function onCallEvent(
  subscriber: Redis,
  listener: (event: CallEvent) => void,
): Promise<void> {
  async function read(): Promise<void> {
    while (true) {
      const item = await subscriber.brpop(CHANNEL, 0); // espera o próximo / waits for the next one
      if (item) listener(JSON.parse(item[1]) as CallEvent);
    }
  }
  read().catch(() => {}); // a conexão fechou / the connection was closed
}
