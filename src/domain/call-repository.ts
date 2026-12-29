import type { Call } from './call.js';

/**
 * PRONTO. O domínio diz O QUE precisa; a pasta infra decide COMO.
 * GIVEN. The domain says WHAT it needs; the infra folder decides HOW.
 */
export interface CallRepository {
  /** Cria ou atualiza. / Inserts or updates. */
  save(call: Call): Promise<void>;
  findById(id: string): Promise<Call | null>;
}
