import type { CallSnapshot } from '../calls-api.js';

export type DialResult =
  | { outcome: 'answered' }
  | { outcome: 'failed'; reason: 'busy' | 'no_answer' | 'trunk_error' };

/**
 * PRONTO. O que esperamos de QUALQUER operadora de telefonia.
 * GIVEN. What we expect from ANY telephony company.
 */
export interface TelephonyProvider {
  dial(call: CallSnapshot): Promise<DialResult>;
}
