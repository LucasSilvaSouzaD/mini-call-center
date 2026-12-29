import { describe, expect, it } from 'vitest';
import { createAgentSelector } from '../../src/domain/agent-selector.js';

// Horários da última chamada atendida. / Time of the last answered call.
const at = (time: string) => new Date(`2027-01-04T${time}:00Z`);
const ana = { id: 1, extension: '1001', load: 40, lastCallAt: at('14:50') };
const bruno = { id: 2, extension: '1002', load: 38, lastCallAt: at('14:10') };
const carla = { id: 3, extension: '1003', load: 2, lastCallAt: at('14:55') }; // chegou hoje / started today
const davi = { id: 4, extension: '1004', load: 0, lastCallAt: null }; // ainda não atendeu / no calls yet

describe('2.5 fair distribution: the longest idle agent', () => {
  const pick = (...agents: (typeof ana | typeof davi)[]) => createAgentSelector('longest-idle').pick(agents)?.id;

  it('escolhe quem está há mais tempo sem atender, e não quem atendeu menos | picks whoever has been waiting the longest, not whoever took fewer calls', () => {
    expect(pick(ana, bruno, carla)).toBe(2);
  });

  it('quem ainda não atendeu ninguém vai primeiro | whoever has not taken any call goes first', () => {
    expect(pick(ana, bruno, davi, carla)).toBe(4);
  });

  it('no empate, fica com o primeiro da lista | on a tie, keeps the first one in the list', () => {
    expect(pick({ ...ana, id: 7, lastCallAt: at('14:00') }, { ...ana, id: 8, lastCallAt: at('14:00') })).toBe(7);
  });

  it('sem atendentes, devolve null | returns null without agents', () => {
    expect(createAgentSelector('longest-idle').pick([])).toBeNull();
  });

  it('não muda a lista que recebeu | does not change the list it received', () => {
    const agents = Object.freeze([ana, bruno]);
    expect(createAgentSelector('longest-idle').pick(agents)?.id).toBe(2);
  });
});
