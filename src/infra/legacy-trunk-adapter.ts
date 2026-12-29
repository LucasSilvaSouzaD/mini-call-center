import type { CallSnapshot } from '../calls-api.js';
import type { DialResult, TelephonyProvider } from '../domain/telephony-provider.js';
import type { LegacySipTrunk } from './legacy-sip-trunk.js';

/**
 * TAREFA 2.5, ADAPTER: faça a biblioteca antiga da operadora parecer com a nossa
 * interface. Só este arquivo conhece códigos SIP.
 *   callback -> Promise
 *   200 answered · 486 busy · 480 e 408 no_answer · qualquer outro trunk_error
 *   erro da biblioteca também é trunk_error: resolva, não rejeite
 *
 * TASK 2.5, ADAPTER: make the old library of the telephony company look like our
 * interface. Only this file knows SIP codes.
 *   callback -> Promise
 *   200 answered · 486 busy · 480 and 408 no_answer · anything else trunk_error
 *   an error from the library is also trunk_error: resolve, do not reject
 */
export class LegacyTrunkAdapter implements TelephonyProvider {
  constructor(private readonly trunk: Pick<LegacySipTrunk, 'placeCall'>) {}

  dial(call: CallSnapshot): Promise<DialResult> {
    return Promise.reject(new Error('TODO 2.5'));
  }
}
