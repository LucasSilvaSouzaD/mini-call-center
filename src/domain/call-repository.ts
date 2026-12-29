import type { Call } from './call.js';

/**
 * O domínio diz O QUE precisa; a pasta infra decide COMO.
 * The domain says WHAT it needs; the infra folder decides HOW.
 */
export interface CallRepository {
  /** Cria ou atualiza. / Inserts or updates. */
  save(call: Call): Promise<void>;
  findById(id: string): Promise<Call | null>;
}
