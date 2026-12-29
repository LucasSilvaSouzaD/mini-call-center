export interface Agent {
  id: number;
  extension: string;
  load: number; // quantas já atendeu / how many already answered
  lastCallAt: Date | null; // a última que atendeu / the last one answered
}

/** Quem fica com a chamada? Padrão STRATEGY. / Who gets the call? STRATEGY pattern. */
export interface AgentSelector {
  pick(agents: readonly Agent[]): Agent | null;
}

export class RoundRobinSelector implements AgentSelector {
  private next = 0;

  pick(agents: readonly Agent[]): Agent | null {
    if (agents.length === 0) return null;
    const agent = agents[this.next % agents.length] ?? null;
    this.next++;
    return agent;
  }
}

export class LeastBusySelector implements AgentSelector {
  pick(agents: readonly Agent[]): Agent | null {
    return agents.reduce<Agent | null>(
      (best, agent) => (best === null || agent.load < best.load ? agent : best),
      null,
    );
  }
}

// Aberto/fechado: estratégia nova = classe nova + uma linha aqui.
// Open/closed: a new strategy = a new class + one line here.
const strategies = {
  'round-robin': () => new RoundRobinSelector(),
  'least-busy': () => new LeastBusySelector(),
} satisfies Record<string, () => AgentSelector>;

export function createAgentSelector(name: string): AgentSelector {
  if (!Object.hasOwn(strategies, name)) throw new Error(`Unknown agent selector "${name}"`);
  return strategies[name as keyof typeof strategies]();
}
