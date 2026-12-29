import type { CallEvents } from '../domain/call-events.js';
import type { CallRepository } from '../domain/call-repository.js';
import type { TelephonyProvider } from '../domain/telephony-provider.js';
import type { DialJob } from './dial-queue.js';

export interface DialDeps {
  repository: CallRepository;
  provider: TelephonyProvider;
  events: CallEvents;
  /** O atendente que fica com a chamada. / The agent who takes the call. */
  pickAgent: () => Promise<number | null>;
}

// skipped = não havia nada a fazer / there was nothing to do
export type DialOutcome = 'answered' | 'failed' | 'skipped';

/**
 * TAREFA 4.1: o que o discador faz com cada chamada da fila. Escreva nesta ordem:
 *   1. busque a chamada; se não existe ou já terminou, devolva 'skipped'
 *   2. startDialing() e SALVE antes de ligar
 *   3. ligue. Se a operadora lançar um erro, trate como 'trunk_error'
 *   4. atendeu: answer(atendente), salve, avise 'call.answered', devolva 'answered'
 *   5. falhou e canRetry: requeue(), salve e LANCE um erro com o motivo: é assim que
 *      pedimos para o Bull tentar de novo
 *   6. falhou sem tentativas: fail(motivo), salve, avise 'call.failed', devolva 'failed'
 *   7. por último: a chamada já chega em 'dialing', porque um worker morreu no meio.
 *      Se canRetry, requeue() e siga; senão, fail('worker_crash') como no passo 6
 *
 * TASK 4.1: what the dialer does with each call from the queue. Write it in this order:
 *   1. find the call; if it does not exist or is finished, return 'skipped'
 *   2. startDialing() and SAVE before dialing
 *   3. dial. If the telephony company throws, treat it as 'trunk_error'
 *   4. answered: answer(agent), save, publish 'call.answered', return 'answered'
 *   5. failed and canRetry: requeue(), save and THROW an error with the reason: that is
 *      how we ask Bull to try again
 *   6. failed with no attempts left: fail(reason), save, publish 'call.failed', return
 *      'failed'
 *   7. last: the call arrives already 'dialing', because a worker died in the middle.
 *      If canRetry, requeue() and go on; otherwise fail('worker_crash') as in step 6
 */
export function createDialProcessor(deps: DialDeps) {
  return async (job: { data: DialJob }): Promise<DialOutcome> => {
    throw new Error('TODO 4.1');
  };
}
