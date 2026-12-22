import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { iniciarBancoTeste, pararBanco } from './helpers/banco.js';

describe('GET /health', () => {
  it('responde sem autenticação', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.banco).toBe('desconectado');
  });
});

describe('GET /health/banco', () => {
  it('sem conexão com o banco responde 503 com OK 0', async () => {
    const res = await request(app).get('/health/banco');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ OK: 0, erro: 'banco indisponível' });
  });
});

describe('GET /health/banco com banco conectado', () => {
  beforeAll(iniciarBancoTeste);
  afterAll(pararBanco);

  it('responde 200 com OK 1', async () => {
    const res = await request(app).get('/health/banco');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ OK: 1 });
  });
});

describe('rota inexistente', () => {
  it('responde 404 no formato de erro da API', async () => {
    const res = await request(app).get('/rota-que-nao-existe');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
