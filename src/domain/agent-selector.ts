export interface Agent {
  id: number;
  extension: string; // ramal
  load: number; // quantas chamadas já atendeu / how many calls they already took
}

/**
 * TAREFA 2.3, STRATEGY: a chamada foi atendida; qual atendente fica com ela? Uma
 * interface, várias formas de escolher. Sem atendentes, devolva null.
 *
 * TASK 2.3, STRATEGY: the call was answered; which agent takes it? One interface,
 * several ways to choose. Without agents, return null.
 */
export interface AgentSelector {
  pick(agents: readonly Agent[]): Agent | null;
}

/** Rodízio: 1, 2, 3, 1, 2... / Takes turns: 1, 2, 3, 1, 2... */
export class RoundRobinSelector implements AgentSelector {
  pick(agents: readonly Agent[]): Agent | null {
    throw new Error('TODO 2.3');
  }
}

/** O menos ocupado; no empate, o primeiro. / The least busy; on a tie, the first. */
export class LeastBusySelector implements AgentSelector {
  pick(agents: readonly Agent[]): Agent | null {
    throw new Error('TODO 2.3');
  }
}

/**
 * TAREFA 2.3, FACTORY: 'round-robin' ou 'least-busy' (vem de uma variável de ambiente)
 * vira um objeto. Nome desconhecido: lance um erro que mostre o nome. Tente fazer de um
 * jeito em que uma estratégia nova não exija outro `if`.
 *
 * TASK 2.3, FACTORY: 'round-robin' or 'least-busy' (from an environment variable) becomes
 * an object. Unknown name: throw an error that shows it. Try to write it so that a new
 * strategy does not need another `if`.
 */
export function createAgentSelector(name: string): AgentSelector {
  throw new Error('TODO 2.3');
}
