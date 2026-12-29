import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { SimpleCalls } from '../../src/application/simple-calls.js';
import { createApp } from '../../src/http/app.js';

const newApp = () => createApp({ calls: new SimpleCalls() });
const valid = { from: '1000', to: '+5511999990000' };

describe('1.1 POST /calls', () => {
  it('cria a chamada na fila e responde 201 com o Location | creates a queued call and answers 201 with its Location', async () => {
    const res = await request(newApp()).post('/calls').send(valid);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      ...valid,
      status: 'queued',
      attempts: 0,
      agentId: null,
      failureReason: null,
    });
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(new Date(res.body.createdAt).toISOString()).toBe(res.body.createdAt);
    expect(res.headers.location).toBe(`/calls/${res.body.id}`);
  });

  it.each([
    ['sem corpo', 'no body', undefined],
    ['falta o "to"', 'missing "to"', { from: '1000' }],
    ['letras no número', 'letters in the number', { from: '1000', to: 'call-me' }],
    ['número em vez de texto', 'a number instead of a string', { from: '1000', to: 11999990000 }],
  ])('responde 400 com uma mensagem: %s | answers 400 with a message: %s', async (_pt, _en, body) => {
    const res = await request(newApp()).post('/calls').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('responde 400 quando o JSON está quebrado | answers 400 when the JSON itself is broken', async () => {
    const res = await request(newApp())
      .post('/calls')
      .set('Content-Type', 'application/json')
      .send('{"from": ');

    expect(res.status).toBe(400);
  });
});

describe('1.1 GET /calls/:id', () => {
  it('devolve a chamada que foi criada | returns the call that was created', async () => {
    const app = newApp();
    const created = await request(app).post('/calls').send(valid);

    const res = await request(app).get(`/calls/${created.body.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual(created.body);
  });

  it('responde 404 para um id que não existe | answers 404 for an unknown id', async () => {
    const res = await request(newApp()).get('/calls/unknown');

    expect(res.status).toBe(404);
    expect(res.body.error).toEqual(expect.any(String));
  });

  it('responde 500 sem mostrar detalhes internos | answers 500 without leaking internal details', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = createApp({
      calls: {
        create: async () => Promise.reject(new Error('unused')),
        findById: async () => Promise.reject(new Error('password authentication failed')),
      },
    });

    const res = await request(app).get('/calls/1');
    log.mockRestore();

    expect(res.status).toBe(500);
    expect(res.headers['content-type']).toContain('application/json');
    expect(res.text).not.toContain('password');
  });
});
