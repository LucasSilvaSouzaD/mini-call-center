import { describe, expect, it } from 'vitest';
import { Call, MAX_ATTEMPTS } from '../../src/domain/call.js';
import { InvalidTransitionError, ValidationError } from '../../src/errors.js';

const newCall = () => Call.create({ from: '1000', to: '+5511999990000' });

function dialingCall(): Call {
  const call = newCall();
  call.startDialing();
  return call;
}

describe('2.1 Call: encapsulation', () => {
  it('começa na fila, com zero tentativas | starts queued with zero attempts', () => {
    const now = new Date('2027-01-04T17:00:00Z');
    const call = Call.create({ from: '1000', to: '1101' }, now);

    expect(call.toSnapshot()).toEqual({
      id: call.id,
      from: '1000',
      to: '1101',
      status: 'queued',
      attempts: 0,
      agentId: null,
      failureReason: null,
      createdAt: now.toISOString(),
    });
  });

  it('não nasce com número inválido | cannot be created with an invalid number', () => {
    expect(() => Call.create({ from: '1000', to: 'abc' })).toThrow(ValidationError);
  });

  it('não deixa ninguém de fora mudar o estado | does not let the outside change its state', () => {
    const call = newCall();
    call.toSnapshot().status = 'answered';
    expect(call.status).toBe('queued');

    const snapshot = newCall().toSnapshot();
    const restored = Call.restore(snapshot);
    snapshot.status = 'answered';
    expect(restored.status).toBe('queued');
  });

  it('pode ser refeita de um snapshot sem perder nada | can be rebuilt from a snapshot without losing anything', () => {
    const call = dialingCall();
    expect(Call.restore(call.toSnapshot()).toSnapshot()).toEqual(call.toSnapshot());
  });
});

describe('2.1 Call: state machine', () => {
  it('soma uma tentativa a cada discagem | counts an attempt each time it is dialed', () => {
    const call = dialingCall();
    expect(call.toSnapshot()).toMatchObject({ status: 'dialing', attempts: 1 });
  });

  it('dialing -> answered, com o atendente que pegou | dialing -> answered, with the agent who took it', () => {
    const call = dialingCall();
    call.answer(2);
    expect(call.toSnapshot()).toMatchObject({ status: 'answered', agentId: 2 });
  });

  it('dialing -> failed, com o motivo | dialing -> failed, with the reason', () => {
    const call = dialingCall();
    call.fail('busy');
    expect(call.toSnapshot()).toMatchObject({ status: 'failed', failureReason: 'busy' });
  });

  it('só volta para a fila enquanto há tentativas | goes back to the queue only while there are attempts left', () => {
    const call = newCall();
    for (let i = 1; i < MAX_ATTEMPTS; i++) {
      call.startDialing();
      expect(call.canRetry).toBe(true);
      call.requeue();
    }
    call.startDialing();

    expect(call.canRetry).toBe(false);
    expect(() => call.requeue()).toThrow(InvalidTransitionError);
    expect(call.status).toBe('dialing');
  });

  it.each([
    ['atender uma chamada na fila', 'answer a queued call', newCall, (c: Call) => c.answer(1)],
    ['falhar uma chamada na fila', 'fail a queued call', newCall, (c: Call) => c.fail('busy')],
    ['devolver à fila quem já está nela', 'requeue a queued call', newCall, (c: Call) => c.requeue()],
    ['discar duas vezes', 'dial twice', dialingCall, (c: Call) => c.startDialing()],
  ])('recusa %s e não muda nada | refuses to %s and changes nothing', (_pt, _en, build, action) => {
    const call = build();
    const before = call.toSnapshot();
    expect(() => action(call)).toThrow(InvalidTransitionError);
    expect(call.toSnapshot()).toEqual(before);
  });

  it('depois de atendida, não muda mais | is final once answered', () => {
    const call = dialingCall();
    call.answer(1);
    expect(() => call.fail('busy')).toThrow(InvalidTransitionError);
    expect(() => call.startDialing()).toThrow(InvalidTransitionError);
  });
});
