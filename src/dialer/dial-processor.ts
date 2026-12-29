import type { CallEvents } from '../domain/call-events.js';
import type { CallRepository } from '../domain/call-repository.js';
import { Call } from '../domain/call.js';
import type { DialResult, TelephonyProvider } from '../domain/telephony-provider.js';
import type { DialJob } from './dial-queue.js';

export interface DialDeps {
  repository: CallRepository;
  provider: TelephonyProvider;
  events: CallEvents;
  pickAgent: () => Promise<number | null>;
}

export type DialOutcome = 'answered' | 'failed' | 'skipped';

/**
 * O discador: recebe um job da fila, liga e decide o que fazer com o resultado.
 * The dialer: receives a job from the queue, dials and decides what to do next.
 */
export function createDialProcessor(deps: DialDeps) {
  const { repository, provider, events, pickAgent } = deps;

  return async (job: { data: DialJob }): Promise<DialOutcome> => {
    let call = await repository.findById(job.data.callId);
    if (!call) return 'skipped';

    // O job voltou depois de uma queda do discador: começa de novo.
    // The job came back after the dialer went down: start again.
    if (call.status !== 'queued') {
      call = Call.restore({ ...call.toSnapshot(), status: 'queued' });
    }

    call.startDialing();
    await repository.save(call);
    await events.publish({ type: 'call.dialing', callId: call.id });

    const result: DialResult = await provider
      .dial(call.toSnapshot())
      .catch(() => ({ outcome: 'failed', reason: 'trunk_error' }) as const);

    if (result.outcome === 'answered') {
      call.answer(await pickAgent());
      await repository.save(call);
      await events.publish({ type: 'call.answered', callId: call.id });
      return 'answered';
    }

    if (call.canRetry) {
      call.requeue();
      await repository.save(call);
      await events.publish({ type: 'call.retrying', callId: call.id });
      // Lançar o erro é pedir ao Bull para tentar de novo, com backoff.
      // Throwing asks Bull to try again, with backoff.
      throw new Error(result.reason);
    }

    call.fail(result.reason);
    await repository.save(call);
    await events.publish({ type: 'call.failed', callId: call.id });
    return 'failed';
  };
}
