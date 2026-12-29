import { describe, expect, it } from 'vitest';
import { createAgentSelector, LeastBusySelector, RoundRobinSelector } from '../../src/domain/agent-selector.js';

const ana = { id: 1, extension: '1001', load: 5, lastCallAt: new Date('2027-01-04T15:00:00Z') };
const bruno = { id: 2, extension: '1002', load: 1, lastCallAt: new Date('2027-01-04T14:00:00Z') };
const carla = { id: 3, extension: '1003', load: 1, lastCallAt: new Date('2027-01-04T16:00:00Z') };

describe('base Strategy: who takes the call', () => {
  it('round robin faz rodízio | round robin takes turns', () => {
    const selector = new RoundRobinSelector();
    const picked = [1, 2, 3, 4].map(() => selector.pick([ana, bruno, carla])?.id);
    expect(picked).toEqual([1, 2, 3, 1]);
  });

  it('least busy escolhe o menos ocupado; no empate, o primeiro | least busy picks the smallest load, first one on a tie', () => {
    const agents = Object.freeze([ana, bruno, carla]);
    expect(new LeastBusySelector().pick(agents)).toEqual(bruno);
  });

  it.each([new RoundRobinSelector(), new LeastBusySelector()])('sem atendentes, devolve null | returns null without agents', (selector) => {
    expect(selector.pick([])).toBeNull();
  });
});

describe('base Factory: strategy by name', () => {
  it('cria a estratégia pelo nome | creates the strategy from a configuration value', () => {
    expect(createAgentSelector('round-robin')).toBeInstanceOf(RoundRobinSelector);
    expect(createAgentSelector('least-busy')).toBeInstanceOf(LeastBusySelector);
  });

  it('dá erro claro para um nome desconhecido | fails loudly on an unknown name', () => {
    expect(() => createAgentSelector('random')).toThrow('random');
    expect(() => createAgentSelector('toString')).toThrow('toString');
  });
});
