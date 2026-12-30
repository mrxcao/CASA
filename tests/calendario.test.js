import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { Usuario } from '../src/modules/usuarios/usuario.model.js';
import { emitirToken } from '../src/modules/tokens/token.service.js';
import { hashSenha } from '../src/shared/senha.js';
import { iniciarBancoTeste, pararBanco } from './helpers/banco.js';

let token;
let prestadorId;
let produtoId;
let lojaId;
let visitaId;
let compraId;

beforeAll(async () => {
  await iniciarBancoTeste();
  const usuario = await Usuario.create({
    nome: 'Teste',
    email: 'calendario@casa.test',
    papel: 'membro',
    senhaHash: await hashSenha('senha-forte-123'),
  });
  token = await emitirToken({
    usuario: usuario._id,
    papel: 'membro',
    tipo: 'sessao',
    nome: 'teste',
  });

  const tipo = await api('post', '/api/v1/tipos-prestador', { nome: 'Eletricista' });
  const prestador = await api('post', '/api/v1/prestadores', {
    nome: 'Carlos',
    tipos: [tipo.body._id],
  });
  const produto = await api('post', '/api/v1/produtos', { nome: 'Inversor solar' });
  const loja = await api('post', '/api/v1/lojas', { nome: 'Loja online', online: true });
  prestadorId = prestador.body._id;
  produtoId = produto.body._id;
  lojaId = loja.body._id;
  const visita = await api('post', '/api/v1/tipos-calendario', {
    nome: 'Visita de prestador',
    vinculo: 'prestador',
  });
  const compra = await api('post', '/api/v1/tipos-calendario', {
    nome: 'Compra',
    vinculo: 'produto',
  });
  visitaId = visita.body._id;
  compraId = compra.body._id;
});

afterAll(pararBanco);

const api = (metodo, caminho, corpo) => {
  const req = request(app)
    [metodo](caminho)
    .set({ Authorization: `Bearer ${token}` });
  return corpo === undefined ? req : req.send(corpo);
};

describe('regras de visita e compra', () => {
  it('visita sem prestador devolve 400 apontando o campo', async () => {
    const res = await api('post', '/api/v1/calendario', {
      tipo: visitaId,
      entrada: '2026-12-10T13:00:00-03:00',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.details.some((d) => d.campo === 'prestador')).toBe(true);
  });

  it('compra sem produto devolve 400', async () => {
    const res = await api('post', '/api/v1/calendario', {
      tipo: compraId,
      entrada: '2026-12-10T13:00:00-03:00',
    });
    expect(res.status).toBe(400);
  });

  it('saída anterior à entrada devolve 400', async () => {
    const res = await api('post', '/api/v1/calendario', {
      tipo: visitaId,
      prestador: prestadorId,
      entrada: '2026-12-10T13:00:00-03:00',
      saida: '2026-12-10T12:00:00-03:00',
    });
    expect(res.status).toBe(400);
  });

  it('prestador inexistente devolve 400 REFERENCIA_INVALIDA', async () => {
    const res = await api('post', '/api/v1/calendario', {
      tipo: visitaId,
      prestador: '000000000000000000000003',
      entrada: '2026-12-10T13:00:00-03:00',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('REFERENCIA_INVALIDA');
  });

  it('valor fracionado e status desconhecido devolvem 400', async () => {
    const valor = await api('post', '/api/v1/calendario', {
      tipo: compraId,
      produto: produtoId,
      entrada: '2026-12-10T13:00:00-03:00',
      valorCentavos: 10.5,
    });
    expect(valor.status).toBe(400);

    const status = await api('post', '/api/v1/calendario', {
      tipo: compraId,
      produto: produtoId,
      entrada: '2026-12-10T13:00:00-03:00',
      status: 'talvez',
    });
    expect(status.status).toBe(400);
  });
});

describe('calendário', () => {
  it('cria visita e compra válidas, com status padrão agendado', async () => {
    const visita = await api('post', '/api/v1/calendario', {
      tipo: visitaId,
      prestador: prestadorId,
      entrada: '2026-12-10T13:00:00-03:00',
      saida: '2026-12-10T15:00:00-03:00',
      titulo: 'Troca de disjuntor',
      valorCentavos: 15000,
    });
    expect(visita.status).toBe(201);
    expect(visita.body.status).toBe('agendado');

    const compra = await api('post', '/api/v1/calendario', {
      tipo: compraId,
      produto: produtoId,
      loja: lojaId,
      entrada: '2026-12-20T10:00:00Z',
      valorCentavos: 899900,
    });
    expect(compra.status).toBe(201);
    expect(compra.body.loja).toBe(lojaId);
  });

  it('filtra por período e por tipo', async () => {
    const periodo = await api(
      'get',
      '/api/v1/calendario?de=2026-12-01T00:00:00Z&ate=2026-12-15T00:00:00Z',
    );
    expect(periodo.status).toBe(200);
    expect(periodo.body.data.length).toBeGreaterThan(0);
    expect(periodo.body.data.every((r) => r.tipo === visitaId)).toBe(true);

    const compras = await api('get', `/api/v1/calendario?tipo=${compraId}`);
    expect(compras.body.data.every((r) => r.tipo === compraId)).toBe(true);
  });

  it('atualiza status e remove fisicamente', async () => {
    const criado = await api('post', '/api/v1/calendario', {
      tipo: visitaId,
      prestador: prestadorId,
      entrada: '2026-12-11T09:00:00-03:00',
    });
    const id = criado.body._id;

    const atualizado = await api('patch', `/api/v1/calendario/${id}`, { status: 'realizado' });
    expect(atualizado.body.status).toBe('realizado');

    const removido = await api('delete', `/api/v1/calendario/${id}`);
    expect(removido.status).toBe(204);

    const depois = await api('get', `/api/v1/calendario/${id}`);
    expect(depois.status).toBe(404);
  });

  it('sem token devolve 401', async () => {
    const res = await request(app).get('/api/v1/calendario');
    expect(res.status).toBe(401);
  });
});
