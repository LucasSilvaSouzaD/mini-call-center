/**
 * O contrato entre o HTTP e o resto do sistema. SimpleCalls cumpre com a memória;
 * CallService, com regras, eventos e banco. As rotas não percebem a diferença.
 *
 * The contract between HTTP and the rest of the system. SimpleCalls fulfils it with
 * memory; CallService, with rules, events and a database. The routes cannot tell.
 */
export interface CallsApi {
  create(input: NewCall): Promise<CallSnapshot>;
  findById(id: string): Promise<CallSnapshot | null>;
}

// queued = na fila · dialing = discando · answered = atendida · failed = falhou
export type CallStatus = 'queued' | 'dialing' | 'answered' | 'failed';

export interface NewCall {
  from: string; // quem liga / who calls
  to: string; // quem recebe / who receives
}

/**
 * Os dados de uma chamada em um momento, sem regras.
 * The data of a call at one moment, without rules.
 */
export interface CallSnapshot {
  id: string;
  from: string;
  to: string;
  status: CallStatus;
  attempts: number; // quantas vezes já discou / how many times it was dialed
  agentId: number | null; // atendente / agent
  failureReason: string | null;
  createdAt: string; // ISO 8601
}

export type StatusSummary = Record<CallStatus | 'total', number>;

/**
 * Aceita "+5511999990000" ou o ramal "1001": + opcional e de 3 a 15 dígitos.
 * Accepts "+5511999990000" or extension "1001": optional +, then 3 to 15 digits.
 */
export function isPhone(value: unknown): value is string {
  return typeof value === 'string' && /^\+?\d{3,15}$/.test(value);
}
