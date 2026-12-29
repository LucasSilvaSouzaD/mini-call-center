import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import type { Redis } from 'ioredis';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import type { CallEvent } from '../../src/domain/call-events.js';
import { LIVE_PATH, LiveCalls, onCallEvent, publishCallEvent } from '../../src/realtime/live-calls.js';
import { createTestRedis, waitFor } from '../support/infra.js';

const event: CallEvent = { type: 'call.answered', callId: '1' };

describe('base LiveCalls (no Redis needed)', () => {
  let server: Server;
  let live: LiveCalls | undefined;
  let clients: WebSocket[];

  beforeEach(async () => {
    clients = [];
    server = createServer().listen(0, '127.0.0.1');
    await once(server, 'listening');
    live = new LiveCalls(server);
  });
  afterEach(async () => {
    for (const client of clients) client.terminate();
    await live?.close().catch(() => {});
    live = undefined;
    server.close();
  });

  async function connect(): Promise<{ client: WebSocket; received: CallEvent[] }> {
    const client = new WebSocket(`ws://127.0.0.1:${(server.address() as AddressInfo).port}${LIVE_PATH}`);
    clients.push(client);
    const received: CallEvent[] = [];
    client.on('message', (data) => received.push(JSON.parse(data.toString())));
    await once(client, 'open');
    return { client, received };
  }

  it('envia o evento a todos os navegadores ligados | sends the event to every connected browser', async () => {
    const [a, b] = [await connect(), await connect()];
    live?.broadcast(event);
    await waitFor(() => a.received.length === 1 && b.received.length === 1);
    expect(a.received).toEqual([event]);
    expect(b.received).toEqual([event]);
  });

  it('continua funcionando quando um navegador sai | keeps working after one browser leaves', async () => {
    const [leaves, stays] = [await connect(), await connect()];
    leaves.client.terminate();
    live?.broadcast(event);
    await waitFor(() => stays.received.length === 1);
  });

  it('desliga todos ao fechar | disconnects everyone on close', async () => {
    const { client } = await connect();
    const closed = once(client, 'close');
    await live?.close();
    await closed;
    expect(client.readyState).toBe(WebSocket.CLOSED);
  });
});

describe('4.4 every API server hears the dialer', () => {
  const connections: Redis[] = [];
  async function connection(): Promise<Redis> {
    const redis = await createTestRedis();
    connections.push(redis);
    return redis;
  }
  afterEach(() => {
    for (const redis of connections.splice(0)) redis.disconnect();
  });

  it('dois servidores recebem o mesmo evento | two servers receive the same event', async () => {
    const [worker, server1, server2] = [await connection(), await connection(), await connection()];
    const received: string[] = [];
    await onCallEvent(server1, (e) => received.push(`server 1: ${e.type}`));
    await onCallEvent(server2, (e) => received.push(`server 2: ${e.type}`));

    await publishCallEvent(worker, event);

    await sleep(300);
    expect(received.sort()).toEqual(['server 1: call.answered', 'server 2: call.answered']);
  });
});
