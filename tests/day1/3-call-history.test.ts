import { setImmediate as nextTurn, setTimeout as sleep } from 'node:timers/promises';
import { describe, expect, it, vi } from 'vitest';
import type { CallEvent } from '../../src/domain/call-events.js';
import { CallHistory, type HistoryEntry } from '../../src/history/call-history.js';

const event = (callId: number | string): CallEvent => ({ type: 'call.created', callId: String(callId) });

function setup() {
  const batches: string[][] = [];
  const history = new CallHistory(async (entries) => {
    batches.push(entries.map((e) => e.callId));
  });
  return { batches, history };
}

describe('1.3 call history', () => {
  it('grava o evento com a hora | stores the event with its time', async () => {
    const saved: HistoryEntry[] = [];
    const history = new CallHistory(async (entries) => void saved.push(...entries));
    history.add(event(1));
    await sleep(10);
    expect(saved).toEqual([{ type: 'call.created', callId: '1', at: expect.any(String) }]);
    expect(new Date(saved[0]!.at).toISOString()).toBe(saved[0]!.at);
  });

  it('500 eventos juntos viram UMA gravação, em ordem | 500 events together become ONE write, in order', async () => {
    const { batches, history } = setup();
    for (let i = 0; i < 500; i++) history.add(event(i));
    expect(batches).toEqual([]); // quem chamou add não esperou nada / whoever called add did not wait
    await sleep(10);
    expect(batches).toHaveLength(1);
    expect(batches[0]).toEqual([...Array(500).keys()].map(String));
  });

  it('eventos vindos de promises entram no mesmo lote | events coming from promises join the same batch', async () => {
    const { batches, history } = setup();
    history.add(event('a'));
    void Promise.resolve()
      .then(() => {})
      .then(() => history.add(event('b')));
    await sleep(10);
    expect(batches).toEqual([['a', 'b']]);
  });

  it('100 respostas do banco chegando juntas viram poucas gravações | 100 database answers arriving together become a few writes', async () => {
    const { batches, history } = setup();
    // Cada timer é um callback separado do event loop, como cada resposta que chega pela rede.
    // Each timer is a separate event loop callback, like each answer that arrives from the network.
    for (let i = 0; i < 100; i++) setTimeout(() => history.add(event(i)), 5);
    await sleep(60);
    expect(batches.flat()).toHaveLength(100);
    expect(batches.length, 'número de gravações / number of writes').toBeLessThan(20);
  });

  it('eventos de uma volta seguinte vão em outro lote | events from a later turn go in another batch', async () => {
    const { batches, history } = setup();
    history.add(event('a'));
    await nextTurn();
    await nextTurn();
    history.add(event('b'));
    await sleep(10);
    expect(batches).toEqual([['a'], ['b']]);
  });

  it('se a gravação falha, chama onError e continua funcionando | if a write fails, calls onError and keeps working', async () => {
    const onError = vi.fn();
    const save = vi.fn().mockRejectedValueOnce(new Error('database down')).mockResolvedValue(undefined);
    const history = new CallHistory(save, onError);
    history.add(event('a'));
    await sleep(10);
    history.add(event('b'));
    await sleep(10);
    expect(onError).toHaveBeenCalledOnce();
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('flush espera o que falta gravar | flush waits for everything still being written', async () => {
    const saved: string[] = [];
    const history = new CallHistory(async (entries) => {
      await sleep(20);
      saved.push(...entries.map((e) => e.callId));
    });
    history.add(event('a'));
    await nextTurn();
    await nextTurn(); // 'a' está sendo gravado / 'a' is being written
    history.add(event('b'));
    await history.flush();
    expect(saved.sort()).toEqual(['a', 'b']);
  });

  it('sem eventos, não grava nada | without events, writes nothing', async () => {
    const { batches, history } = setup();
    await history.flush();
    expect(batches).toEqual([]);
  });
});
