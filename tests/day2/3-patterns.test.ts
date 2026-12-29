import { describe, expect, it, vi } from 'vitest';
import type { CallSnapshot } from '../../src/calls-api.js';
import {
  createAgentSelector,
  LeastBusySelector,
  RoundRobinSelector,
} from '../../src/domain/agent-selector.js';
import { CallEvents } from '../../src/domain/call-events.js';
import { LegacyTrunkAdapter } from '../../src/infra/legacy-trunk-adapter.js';
import type { SipCallback } from '../../src/infra/legacy-sip-trunk.js';

const ana = { id: 1, extension: '1001', load: 5 };
const bruno = { id: 2, extension: '1002', load: 1 };
const carla = { id: 3, extension: '1003', load: 1 };

describe('2.3 Strategy: who takes the call', () => {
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

describe('2.3 Factory: strategy by name', () => {
  it('cria a estratégia pelo nome | creates the strategy from a configuration value', () => {
    expect(createAgentSelector('round-robin')).toBeInstanceOf(RoundRobinSelector);
    expect(createAgentSelector('least-busy')).toBeInstanceOf(LeastBusySelector);
  });

  it('dá erro claro para um nome desconhecido | fails loudly on an unknown name', () => {
    expect(() => createAgentSelector('random')).toThrow('random');
    expect(() => createAgentSelector('toString')).toThrow('toString');
  });
});

describe('2.4 Observer: call events', () => {
  const event = { type: 'call.created', callId: '1' } as const;

  it('avisa só quem se inscreveu naquele evento | notifies only who subscribed to that event', async () => {
    const events = new CallEvents();
    const created = vi.fn();
    const failed = vi.fn();
    events.on('call.created', created);
    events.on('call.failed', failed);

    await events.publish(event);

    expect(created).toHaveBeenCalledExactlyOnceWith(event);
    expect(failed).not.toHaveBeenCalled();
  });

  it('para de avisar quem cancelou | stops notifying after unsubscribing', async () => {
    const events = new CallEvents();
    const listener = vi.fn();
    const unsubscribe = events.on('call.created', listener);
    unsubscribe();
    await events.publish(event);
    expect(listener).not.toHaveBeenCalled();
  });

  it('espera os ouvintes assíncronos | waits for async listeners', async () => {
    const events = new CallEvents();
    let finished = false;
    events.on('call.created', async () => {
      await new Promise((r) => setTimeout(r, 10));
      finished = true;
    });
    await events.publish(event);
    expect(finished).toBe(true);
  });

  it('um ouvinte com erro, síncrono ou não, não atrapalha os outros | one broken listener, sync or async, does not affect the others', async () => {
    const onError = vi.fn();
    const events = new CallEvents(onError);
    const healthy = vi.fn();
    events.on('call.created', () => {
      throw new Error('sync');
    });
    events.on('call.created', async () => {
      throw new Error('async');
    });
    events.on('call.created', healthy);

    await events.publish(event);

    expect(healthy).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenCalledTimes(2);
  });
});

describe('2.5 Adapter: old SIP library behind our interface', () => {
  const call = { from: '1000', to: '1101' } as CallSnapshot;
  const trunkAnswering = (error: Error | null, code?: number) => ({
    placeCall: vi.fn((_from: string, _to: string, callback: SipCallback) => callback(error, code)),
  });

  it.each([
    [200, { outcome: 'answered' }],
    [486, { outcome: 'failed', reason: 'busy' }],
    [480, { outcome: 'failed', reason: 'no_answer' }],
    [408, { outcome: 'failed', reason: 'no_answer' }],
    [503, { outcome: 'failed', reason: 'trunk_error' }],
    [999, { outcome: 'failed', reason: 'trunk_error' }],
  ])('traduz o código SIP %i | translates SIP code %i', async (code, expected) => {
    const trunk = trunkAnswering(null, code);
    expect(await new LegacyTrunkAdapter(trunk).dial(call)).toEqual(expected);
    expect(trunk.placeCall).toHaveBeenCalledWith('1000', '1101', expect.any(Function));
  });

  it('transforma erro da biblioteca em resultado | translates a library error instead of throwing it', async () => {
    const adapter = new LegacyTrunkAdapter(trunkAnswering(new Error('socket hang up')));
    expect(await adapter.dial(call)).toEqual({ outcome: 'failed', reason: 'trunk_error' });
  });
});
