import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { CallService } from '../../src/application/call-service.js';
import { CallEvents } from '../../src/domain/call-events.js';
import { createApp } from '../../src/http/app.js';
import { InMemoryCallRepository } from '../../src/infra/in-memory-call-repository.js';

function setup() {
  const repository = new InMemoryCallRepository();
  const events = new CallEvents();
  return { repository, events, service: new CallService(repository, events) };
}
const input = { from: '1000', to: '1101' };

describe('2.6 CallService: dependencies come from outside', () => {
  it('salva a chamada e devolve o snapshot | saves the call and returns its snapshot', async () => {
    const { repository, service } = setup();
    const created = await service.create(input);
    expect((await repository.findById(created.id))?.toSnapshot()).toEqual(created);
    expect(await service.findById(created.id)).toEqual(created);
    expect(await service.findById('unknown')).toBeNull();
  });

  it('só avisa call.created depois de salvar | publishes call.created only after the call is saved', async () => {
    const { repository, events, service } = setup();
    const foundByListener: boolean[] = [];
    events.on('call.created', async (event) => {
      foundByListener.push((await repository.findById(event.callId)) !== null);
    });
    await service.create(input);
    expect(foundByListener).toEqual([true]);
  });

  it('não avisa nada quando a entrada é inválida | publishes nothing when the input is invalid', async () => {
    const { events, service } = setup();
    let published = 0;
    events.on('call.created', () => void published++);
    await expect(service.create({ from: '1000', to: 'x' })).rejects.toThrow();
    expect(published).toBe(0);
  });

  it('encaixa nas rotas do Dia 1 sem mudar nenhuma | plugs into the Day 1 routes without changing them', async () => {
    const app = createApp({ calls: setup().service });
    const created = await request(app).post('/calls').send(input);
    expect(created.status).toBe(201);
    expect((await request(app).get(`/calls/${created.body.id}`)).body).toEqual(created.body);
    expect((await request(app).post('/calls').send({})).status).toBe(400);
  });
});
