import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { CallService } from '../../src/application/call-service.js';
import { CallEvents } from '../../src/domain/call-events.js';
import { createApp } from '../../src/http/app.js';
import { InMemoryCallRepository } from '../../src/infra/in-memory-call-repository.js';

describe('2.4 Observer: call events', () => {
  const event = { type: 'call.created', callId: '1' } as const;

  it('avisa só quem se inscreveu naquele evento | notifies only who subscribed to that event', async () => {
    const events = new CallEvents();
    const created = vi.fn();
    const failed = vi.fn();
    events.on('call.created', created);
    events.on('call.failed', failed);

    await events.publish(event);

    expect(created).toHaveBeenCalledExactlyOnceWith(event);
    expect(failed).not.toHaveBeenCalled();
  });

  it('para de avisar quem cancelou | stops notifying after unsubscribing', async () => {
    const events = new CallEvents();
    const listener = vi.fn();
    const unsubscribe = events.on('call.created', listener);
    unsubscribe();
    await events.publish(event);
    expect(listener).not.toHaveBeenCalled();
  });

  it('espera os ouvintes assíncronos | waits for async listeners', async () => {
    const events = new CallEvents();
    let finished = false;
    events.on('call.created', async () => {
      await new Promise((r) => setTimeout(r, 10));
      finished = true;
    });
    await events.publish(event);
    expect(finished).toBe(true);
  });

  it('um ouvinte com erro, síncrono ou não, não atrapalha os outros | one broken listener, sync or async, does not affect the others', async () => {
    const onError = vi.fn();
    const events = new CallEvents(onError);
    const healthy = vi.fn();
    events.on('call.created', () => {
      throw new Error('ouvinte com erro / broken listener');
    });
    events.on('call.created', async () => {
      throw new Error('ouvinte async com erro / broken async listener');
    });
    events.on('call.created', healthy);

    await events.publish(event);

    expect(healthy).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it('com a fila fora do ar, quem pediu a chamada ainda recebe 201 | with the queue down, whoever asked for the call still gets 201', async () => {
    const events = new CallEvents(() => {});
    events.on('call.created', async () => {
      throw new Error('Redis down');
    });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = createApp({ calls: new CallService(new InMemoryCallRepository(), events) });
    const res = await request(app).post('/calls').send({ from: '1000', to: '1101' });
    log.mockRestore();
    expect(res.status).toBe(201);
  });
});
