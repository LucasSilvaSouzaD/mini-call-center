import type { CallSnapshot } from '../calls-api.js';
import type { DialResult, TelephonyProvider } from '../domain/telephony-provider.js';
import type { LegacySipTrunk } from './legacy-sip-trunk.js';

/**
 * Traduz a biblioteca antiga para a nossa língua. Padrão ADAPTER; no DDD, uma camada
 * anticorrupção: os códigos SIP não passam daqui.
 * Translates the old library into our language. ADAPTER pattern; in DDD, an
 * anti-corruption layer: the SIP codes stop here.
 */
export class LegacyTrunkAdapter implements TelephonyProvider {
  constructor(private readonly trunk: Pick<LegacySipTrunk, 'placeCall'>) {}

  dial(call: CallSnapshot): Promise<DialResult> {
    return new Promise((resolve) => {
      this.trunk.placeCall(call.from, call.to, (error, sipCode) => {
        resolve(error ? { outcome: 'failed', reason: 'trunk_error' } : translate(sipCode));
      });
    });
  }
}

function translate(sipCode: number | undefined): DialResult {
  switch (sipCode) {
    case 200:
      return { outcome: 'answered' };
    case 486:
      return { outcome: 'failed', reason: 'busy' };
    case 480:
    case 408:
      return { outcome: 'failed', reason: 'no_answer' };
    default:
      return { outcome: 'failed', reason: 'trunk_error' };
  }
}
