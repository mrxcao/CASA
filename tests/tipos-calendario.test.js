import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { Usuario } from '../src/modules/usuarios/usuario.model.js';
import { emitirToken } from '../src/modules/tokens/token.service.js';
import { hashSenha } from '../src/shared/senha.js';
import { iniciarBancoTeste, pararBanco } from './helpers/banco.js';

let token;

const api = (metodo, caminho, corpo) => {
  const req = request(app)
    [metodo](caminho)
    .set({ Authorization: `Bearer ${token}` });
  return corpo === undefined ? req : req.send(corpo);
};

beforeAll(async () => {
  await iniciarBancoTeste();
  const usuario = await Usuario.create({
    nome: 'Teste',
    email: 'tipos-calendario@casa.test',
    papel: 'membro',
    senhaHash: await hashSenha('senha-forte-123'),
  });
  token = await emitirToken({
    usuario: usuario._id,
    papel: 'membro',
    tipo: 'sessao',
    nome: 'teste',
  });
});

afterAll(pararBanco);

describe('tipos de calendário', () => {
  it('cria tipo com vínculo, e vínculo padrão é nenhum', async () => {
    const com = await api('post', '/api/v1/tipos-calendario', {
      nome: 'Manutenção',
      vinculo: 'prestador',
    });
    expect(com.status).toBe(201);
    expect(com.body.vinculo).toBe('prestador');

    const sem = await api('post', '/api/v1/tipos-calendario', { nome: 'Entrega' });
    expect(sem.body.vinculo).toBe('nenhum');
  });

  it('nome repetido devolve 409 e vínculo inválido devolve 400', async () => {
    const dup = await api('post', '/api/v1/tipos-calendario', { nome: 'Manutenção' });
    expect(dup.status).toBe(409);

    const invalido = await api('post', '/api/v1/tipos-calendario', { nome: 'X', vinculo: 'loja' });
    expect(invalido.status).toBe(400);
  });

  it('vínculo não muda depois de criado', async () => {
    const criado = await api('post', '/api/v1/tipos-calendario', {
      nome: 'Reunião',
      vinculo: 'nenhum',
    });
    const res = await api('patch', `/api/v1/tipos-calendario/${criado.body._id}`, {
      vinculo: 'produto',
    });
    expect(res.status).toBe(400);
  });

  it('desativado some da lista e não aceita lançamento novo', async () => {
    const tipo = await api('post', '/api/v1/tipos-calendario', { nome: 'Antigo' });
    const id = tipo.body._id;
    const desativa = await api('delete', `/api/v1/tipos-calendario/${id}`);
    expect(desativa.status).toBe(204);

    const lista = await api('get', '/api/v1/tipos-calendario');
    expect(lista.body.data.some((t) => t._id === id)).toBe(false);

    const lancamento = await api('post', '/api/v1/calendario', {
      tipo: id,
      entrada: '2026-12-10T13:00:00-03:00',
    });
    expect(lancamento.status).toBe(400);
    expect(lancamento.body.error.code).toBe('REFERENCIA_INVALIDA');
  });

  it('tipo sem vínculo não exige prestador nem produto', async () => {
    const tipo = await api('post', '/api/v1/tipos-calendario', { nome: 'Lembrete' });
    const res = await api('post', '/api/v1/calendario', {
      tipo: tipo.body._id,
      entrada: '2026-12-10T13:00:00-03:00',
      titulo: 'Pagar IPTU',
    });
    expect(res.status).toBe(201);
  });
});
