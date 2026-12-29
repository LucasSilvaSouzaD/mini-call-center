import { beforeEach, expect, it } from 'vitest';
import type { CallRepository } from '../../src/domain/call-repository.js';
import { Call } from '../../src/domain/call.js';

/**
 * Um contrato para todas as implementações. Se as duas passam, uma pode substituir a
 * outra: é o princípio de Liskov (o L do SOLID), conferido por um teste.
 *
 * One contract for every implementation. If both pass, one can replace the other: that is
 * the Liskov principle (the L in SOLID), checked by a test.
 */
export function repositoryContract(create: () => CallRepository): void {
  let repository: CallRepository;
  beforeEach(() => {
    repository = create();
  });

  const newCall = () => Call.create({ from: '1000', to: '+5511999990000' });

  it('devolve null para uma chamada que não existe | returns null for a call that does not exist', async () => {
    expect(await repository.findById('0b0e7a0e-0000-4000-8000-000000000000')).toBeNull();
    expect(await repository.findById('not-a-uuid')).toBeNull();
  });

  it('devolve exatamente o que foi salvo | gives back exactly what was saved', async () => {
    const call = newCall();
    await repository.save(call);
    expect((await repository.findById(call.id))?.toSnapshot()).toEqual(call.toSnapshot());
  });

  it('atualiza uma chamada que já existe | updates a call that already exists', async () => {
    const call = newCall();
    await repository.save(call);
    call.startDialing();
    call.fail('busy');
    await repository.save(call);
    expect((await repository.findById(call.id))?.toSnapshot()).toEqual(call.toSnapshot());
  });

  it('não mostra mudanças que ninguém salvou | does not see changes that were not saved', async () => {
    const call = newCall();
    await repository.save(call);
    call.startDialing();
    expect((await repository.findById(call.id))?.status).toBe('queued');
  });
}
