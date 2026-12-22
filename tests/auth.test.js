import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../src/app.js';
import { Usuario } from '../src/modules/usuarios/usuario.model.js';
import { hashSenha } from '../src/shared/senha.js';
import { iniciarBancoTeste, pararBanco } from './helpers/banco.js';

const SENHA = 'senha-forte-123';

async function criarUsuario(dados) {
  return Usuario.create({ ...dados, senhaHash: await hashSenha(SENHA) });
}

function login(email, senha = SENHA) {
  return request(app).post('/api/v1/auth/login').send({ email, senha });
}

async function tokenDe(email) {
  const res = await login(email);
  return res.body.token;
}

describe('auth', () => {
  beforeAll(async () => {
    await iniciarBancoTeste();
    await criarUsuario({ nome: 'Admin', email: 'admin@casa.test', papel: 'admin' });
    await criarUsuario({ nome: 'Membro', email: 'membro@casa.test', papel: 'membro' });
  });

  afterAll(pararBanco);

  it('login com credenciais corretas devolve JWT sem exp e com jti', async () => {
    const res = await login('admin@casa.test');

    expect(res.status).toBe(200);
    const payload = jwt.decode(res.body.token);
    expect(payload.exp).toBeUndefined();
    expect(payload.papel).toBe('admin');
    expect(payload.jti).toBeTruthy();
  });

  it('senha errada devolve 401 com mensagem genérica', async () => {
    const res = await login('admin@casa.test', 'errada-123456');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('CREDENCIAIS_INVALIDAS');
  });

  it('login sem senha devolve 400', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'admin@casa.test' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rota protegida sem token devolve 401', async () => {
    const res = await request(app).get('/api/v1/tokens');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NAO_AUTENTICADO');
  });

  it('token forjado com outro segredo devolve 401', async () => {
    const falso = jwt.sign(
      { sub: 'x', jti: 'x', papel: 'admin' },
      'outro-segredo-qualquer-123456789',
    );
    const res = await request(app).get('/api/v1/tokens').set('Authorization', `Bearer ${falso}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_INVALIDO');
  });

  it('membro não acessa a administração de tokens (403)', async () => {
    await criarUsuario({ nome: 'Comum', email: 'comum@casa.test', papel: 'membro' });
    const token = await tokenDe('comum@casa.test');

    const res = await request(app).get('/api/v1/tokens').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('PERMISSAO_NEGADA');
  });

  it('logout revoga o token usado', async () => {
    const token = await tokenDe('membro@casa.test');

    const sair = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(sair.status).toBe(204);

    const depois = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(depois.status).toBe(401);
    expect(depois.body.error.code).toBe('TOKEN_REVOGADO');
  });

  it('admin cria token de aplicação, lista e revoga', async () => {
    const admin = await tokenDe('admin@casa.test');

    const criado = await request(app)
      .post('/api/v1/tokens')
      .set('Authorization', `Bearer ${admin}`)
      .send({ nome: 'Teste', aplicacao: 'SarnentoZap' });
    expect(criado.status).toBe(201);
    expect(jwt.decode(criado.body.token).exp).toBeUndefined();

    const lista = await request(app).get('/api/v1/tokens').set('Authorization', `Bearer ${admin}`);
    expect(lista.status).toBe(200);
    expect(lista.body.data.some((t) => t.nome === 'Teste')).toBe(true);
    expect(lista.body.data.every((t) => t.jti === undefined)).toBe(true);

    const registro = lista.body.data.find((t) => t.nome === 'Teste');
    const revogado = await request(app)
      .delete(`/api/v1/tokens/${registro._id}`)
      .set('Authorization', `Bearer ${admin}`);
    expect(revogado.status).toBe(204);

    const usado = await request(app)
      .get('/api/v1/tokens')
      .set('Authorization', `Bearer ${criado.body.token}`);
    expect(usado.status).toBe(401);
  });

  it('desativar usuário bloqueia login e tokens já emitidos', async () => {
    const alvo = await criarUsuario({ nome: 'Alvo', email: 'alvo@casa.test', papel: 'membro' });
    const tokenAlvo = await tokenDe('alvo@casa.test');
    const admin = await tokenDe('admin@casa.test');

    const desativa = await request(app)
      .patch(`/api/v1/usuarios/${alvo._id}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ ativo: false });
    expect(desativa.status).toBe(200);
    expect(desativa.body.ativo).toBe(false);

    const comToken = await request(app)
      .get('/api/v1/tokens')
      .set('Authorization', `Bearer ${tokenAlvo}`);
    expect(comToken.status).toBe(401);

    const novoLogin = await login('alvo@casa.test');
    expect(novoLogin.status).toBe(401);
  });

  it('admin não consegue desativar a própria conta', async () => {
    const admin = await Usuario.findOne({ email: 'admin@casa.test' }).lean();
    const token = await tokenDe('admin@casa.test');

    const res = await request(app)
      .patch(`/api/v1/usuarios/${admin._id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ ativo: false });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('OPERACAO_INVALIDA');
  });

  it('bloqueia depois de 5 tentativas erradas no mesmo e-mail (429)', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await login('limite@casa.test', 'errada-123456');
      expect(res.status).toBe(401);
    }

    const bloqueado = await login('limite@casa.test', 'errada-123456');
    expect(bloqueado.status).toBe(429);
    expect(bloqueado.body.error.code).toBe('MUITAS_TENTATIVAS');
  });
});
