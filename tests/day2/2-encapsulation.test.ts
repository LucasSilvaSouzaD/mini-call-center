import { describe, expect, it } from 'vitest';
import { Call } from '../../src/domain/call.js';
import { InMemoryCallRepository } from '../../src/infra/in-memory-call-repository.js';
import { repositoryContract } from '../support/repository-contract.js';

const newCall = () => Call.create({ from: '1000', to: '+5511999990000' });

describe('2.2 encapsulation: nobody changes a call from the outside', () => {
  it('mexer no snapshot não muda a chamada | changing the snapshot does not change the call', () => {
    const call = newCall();
    call.toSnapshot().status = 'answered';
    expect(call.status).toBe('queued');
  });

  it('mexer nos dados de origem não muda a chamada refeita | changing the source data does not change the restored call', () => {
    const snapshot = { ...newCall().toSnapshot() };
    const restored = Call.restore(snapshot);
    snapshot.status = 'answered';
    expect(restored.status).toBe('queued');
  });

  // Os mesmos testes rodam no PostgreSQL, em tests/base. / The same tests run on PostgreSQL.
  repositoryContract(() => new InMemoryCallRepository());
});
