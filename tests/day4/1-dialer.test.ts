import { Queue, Worker } from 'bullmq';
import type { Redis } from 'ioredis';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDialProcessor } from '../../src/dialer/dial-processor.js';
import { DIAL_QUEUE, enqueueDial, type DialJob } from '../../src/dialer/dial-queue.js';
import { CallEvents, type CallEvent } from '../../src/domain/call-events.js';
import { Call, MAX_ATTEMPTS } from '../../src/domain/call.js';
import type { DialResult } from '../../src/domain/telephony-provider.js';
import type { CallSnapshot } from '../../src/calls-api.js';
import { InMemoryCallRepository } from '../../src/infra/in-memory-call-repository.js';
import { LegacyTrunkAdapter } from '../../src/infra/legacy-trunk-adapter.js';
import { createTestRedis, waitFor } from '../support/infra.js';

const answered: DialResult = { outcome: 'answered' };
const busy: DialResult = { outcome: 'failed', reason: 'busy' };

/**
 * `results`: o que a operadora responde, um por tentativa.
 * `results`: what the telephony company answers, one per attempt.
 */
function setup(...results: (DialResult | Error)[]) {
  const repository = new InMemoryCallRepository();
  const events = new CallEvents();
  const published: CallEvent[] = [];
  events.on('call.answered', (e) => void published.push(e));
  events.on('call.failed', (e) => void published.push(e));

  const dial = vi.fn(async () => {
    const result = results.shift() ?? answered;
    if (result instanceof Error) throw result;
    return result;
  });
  const processor = createDialProcessor({ repository, events, provider: { dial }, pickAgent: async () => 7 });
  const snapshot = async (id: string) => (await repository.findById(id))?.toSnapshot();
  const queued = async () => {
    const call = Call.create({ from: '1000', to: '1101' });
    await repository.save(call);
    return call;
  };
  return { repository, published, dial, processor, snapshot, queued };
}

describe('4.1 the same job twice', () => {
  it('é idempotente: o mesmo job duas vezes liga uma vez só | is idempotent: the same job delivered twice dials once', async () => {
    const t = setup(answered);
    const call = await t.queued();
    const job = { data: { callId: call.id } };

    await t.processor(job);
    expect(await t.processor(job)).toBe('skipped');
    expect(t.dial).toHaveBeenCalledOnce();
    expect(t.published).toHaveLength(1);
  });

  it('uma chamada que falhou de vez também não disca de novo | a call that failed for good is not dialed again either', async () => {
    const t = setup(answered);
    const call = await t.queued();
    call.startDialing();
    call.fail('busy');
    await t.repository.save(call);

    expect(await t.processor({ data: { callId: call.id } })).toBe('skipped');
    expect(t.dial).not.toHaveBeenCalled();
  });
});

describe('base dial processor', () => {
  it('atendeu: entrega a um atendente e avisa | answers the call, gives it to an agent and publishes the event', async () => {
    const t = setup(answered);
    const call = await t.queued();

    expect(await t.processor({ data: { callId: call.id } })).toBe('answered');
    expect(await t.snapshot(call.id)).toMatchObject({ status: 'answered', agentId: 7, attempts: 1 });
    expect(t.published).toEqual([{ type: 'call.answered', callId: call.id }]);
  });

  it('salva "dialing" antes de ligar | saves "dialing" before calling the telephony company', async () => {
    const t = setup();
    const call = await t.queued();
    let statusWhileRinging: string | undefined;
    t.dial.mockImplementation(async () => {
      statusWhileRinging = (await t.snapshot(call.id))?.status;
      return answered;
    });
    await t.processor({ data: { callId: call.id } });
    expect(statusWhileRinging).toBe('dialing');
  });

  it.each([
    ['busy', busy],
    ['trunk_error', new Error('socket hang up')],
  ])('devolve à fila e lança erro para o Bull repetir: %s | puts the call back and throws so Bull retries: %s', async (reason: string, result: DialResult | Error) => {
    const t = setup(result);
    const call = await t.queued();

    await expect(t.processor({ data: { callId: call.id } })).rejects.toThrow(reason);
    expect(await t.snapshot(call.id)).toMatchObject({ status: 'queued', attempts: 1 });
    expect(t.published).toEqual([]);
  });

  it('desiste na última tentativa, sem lançar erro | gives up on the last attempt without throwing', async () => {
    const t = setup(busy, busy, busy);
    const call = await t.queued();
    const job = { data: { callId: call.id } };

    await t.processor(job).catch(() => {});
    await t.processor(job).catch(() => {});
    expect(await t.processor(job)).toBe('failed');

    expect(await t.snapshot(call.id)).toMatchObject({ status: 'failed', failureReason: 'busy', attempts: 3 });
    expect(t.published).toEqual([{ type: 'call.failed', callId: call.id }]);
  });

  it('ignora uma chamada que não existe | skips a call that does not exist', async () => {
    const t = setup();
    expect(await t.processor({ data: { callId: 'unknown' } })).toBe('skipped');
    expect(t.dial).not.toHaveBeenCalled();
  });

});

describe('4.3 a dialer died in the middle of a call', () => {
  it('recupera a chamada de um worker que morreu no meio | recovers a call left "dialing" by a worker that crashed', async () => {
    const t = setup(answered);
    const call = await t.queued();
    call.startDialing();
    await t.repository.save(call);

    expect(await t.processor({ data: { callId: call.id } })).toBe('answered');
    expect(await t.snapshot(call.id)).toMatchObject({ status: 'answered', attempts: 2 });
  });

  it('worker morreu e não há tentativas: falha sem ligar de novo | fails a crashed call that has no attempts left, without dialing again', async () => {
    const t = setup();
    const call = Call.restore({ ...(await t.queued()).toSnapshot(), status: 'dialing', attempts: 3 });
    await t.repository.save(call);

    expect(await t.processor({ data: { callId: call.id } })).toBe('failed');
    expect(t.dial).not.toHaveBeenCalled();
    expect((await t.snapshot(call.id))?.status).toBe('failed');
  });
});

describe('4.6 the person declined', () => {
  it('SIP 603 vira "declined" | SIP 603 becomes "declined"', async () => {
    const adapter = new LegacyTrunkAdapter({ placeCall: (_from, _to, callback) => callback(null, 603) });
    expect(await adapter.dial({} as CallSnapshot)).toEqual({ outcome: 'failed', reason: 'declined' });
  });

  it('quem recusou não recebe outra ligação | whoever declined does not get another call', async () => {
    const t = setup({ outcome: 'failed', reason: 'declined' });
    const call = await t.queued();
    expect(await t.processor({ data: { callId: call.id } })).toBe('failed');
    expect(await t.snapshot(call.id)).toMatchObject({ status: 'failed', failureReason: 'declined', attempts: 1 });
    expect(t.published).toEqual([{ type: 'call.failed', callId: call.id }]);
  });
});

describe('4.2 with a real queue', () => {
  let redis: Redis;
  let queue: Queue<DialJob>;
  let worker: Worker<DialJob> | undefined;

  beforeAll(async () => {
    redis = await createTestRedis();
  });
  beforeEach(async () => {
    await redis.flushdb();
    queue = new Queue<DialJob>(DIAL_QUEUE, { connection: redis });
  });
  afterEach(async () => {
    await worker?.close();
    worker = undefined;
    await queue?.close();
  });
  afterAll(() => redis?.disconnect());

  it('enfileirar a mesma chamada duas vezes cria um job só | uses the call id as job id, so enqueuing twice creates one job', async () => {
    await enqueueDial(queue, 'call-1');
    await enqueueDial(queue, 'call-1');
    expect(await queue.getWaitingCount()).toBe(1);
  });

  it('a fila tenta tantas vezes quanto a regra da chamada permite | the queue tries as many times as the rule of the call allows', async () => {
    await enqueueDial(queue, 'call-1', 500);
    const job = await queue.getJob('call-1');
    expect(job?.opts).toMatchObject({ backoff: { type: 'exponential', delay: 500 } });
    expect(job?.opts.attempts, 'tentativas na fila / attempts in the queue').toBe(MAX_ATTEMPTS);
  });

  it('ocupado, ocupado, atendeu: tenta até conseguir | busy, busy, answered: retries until it works', async () => {
    const t = setup(busy, busy, answered);
    const call = await t.queued();
    worker = new Worker<DialJob>(DIAL_QUEUE, t.processor, { connection: redis });
    await enqueueDial(queue, call.id, 20);

    await waitFor(async () => (await t.snapshot(call.id))?.status === 'answered');
    expect(await t.snapshot(call.id)).toMatchObject({ attempts: 3, agentId: 7 });
  });
});
