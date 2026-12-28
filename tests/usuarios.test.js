import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { Usuario } from '../src/modules/usuarios/usuario.model.js';
import { hashSenha } from '../src/shared/senha.js';
import { iniciarBancoTeste, pararBanco } from './helpers/banco.js';

const SENHA = 'senha-forte-123';

function login(email, senha = SENHA) {
  return request(app).post('/api/v1/auth/login').send({ email, senha });
}

async function tokenDe(email, senha) {
  return (await login(email, senha)).body.token;
}

describe('usuarios (admin)', () => {
  let admin;
  let membro;
  let tokenAdmin;
  let tokenMembro;

  beforeAll(async () => {
    await iniciarBancoTeste();
    const senhaHash = await hashSenha(SENHA);
    admin = await Usuario.create({
      nome: 'Admin',
      email: 'admin@casa.test',
      papel: 'admin',
      senhaHash,
    });
    membro = await Usuario.create({
      nome: 'Membro',
      email: 'membro@casa.test',
      papel: 'membro',
      senhaHash,
    });
    tokenAdmin = await tokenDe('admin@casa.test');
    tokenMembro = await tokenDe('membro@casa.test');
  });

  afterAll(pararBanco);

  it('membro recebe 403 em todas as rotas de usuários', async () => {
    const lista = await request(app)
      .get('/api/v1/usuarios')
      .set('Authorization', `Bearer ${tokenMembro}`);
    expect(lista.status).toBe(403);

    const cria = await request(app)
      .post('/api/v1/usuarios')
      .set('Authorization', `Bearer ${tokenMembro}`)
      .send({ nome: 'X', email: 'x@casa.test', senha: SENHA });
    expect(cria.status).toBe(403);
  });

  it('lista usuários sem devolver a senha', async () => {
    const res = await request(app)
      .get('/api/v1/usuarios')
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    for (const u of res.body.data) {
      expect(u.senhaHash).toBeUndefined();
    }
  });

  it('cria usuário membro, sem senha na resposta, e ele consegue entrar', async () => {
    const res = await request(app)
      .post('/api/v1/usuarios')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nome: 'Ana', email: 'ANA@casa.test', senha: 'senha-da-ana-1' });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe('ana@casa.test');
    expect(res.body.papel).toBe('membro');
    expect(res.body.senhaHash).toBeUndefined();

    const entrou = await login('ana@casa.test', 'senha-da-ana-1');
    expect(entrou.status).toBe(200);
  });

  it('criar com e-mail repetido devolve 409', async () => {
    const res = await request(app)
      .post('/api/v1/usuarios')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nome: 'Outra', email: 'membro@casa.test', senha: SENHA });

    expect(res.status).toBe(409);
  });

  it('valida entrada: senha curta, papel inválido e campo desconhecido devolvem 400', async () => {
    const curta = await request(app)
      .post('/api/v1/usuarios')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nome: 'Curta', email: 'curta@casa.test', senha: '123' });
    expect(curta.status).toBe(400);

    const papel = await request(app)
      .post('/api/v1/usuarios')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nome: 'Papel', email: 'papel@casa.test', senha: SENHA, papel: 'root' });
    expect(papel.status).toBe(400);

    const extra = await request(app)
      .post('/api/v1/usuarios')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nome: 'Extra', email: 'extra@casa.test', senha: SENHA, senhaHash: 'x' });
    expect(extra.status).toBe(400);
  });

  it('PATCH sem nenhum campo devolve 400', async () => {
    const res = await request(app)
      .patch(`/api/v1/usuarios/${membro._id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it('admin muda nome e papel de outro usuário', async () => {
    const res = await request(app)
      .patch(`/api/v1/usuarios/${membro._id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nome: 'Membro Renomeado', papel: 'admin' });

    expect(res.status).toBe(200);
    expect(res.body.nome).toBe('Membro Renomeado');
    expect(res.body.papel).toBe('admin');

    await request(app)
      .patch(`/api/v1/usuarios/${membro._id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ papel: 'membro' });
  });

  it('admin não rebaixa nem desativa a própria conta', async () => {
    const rebaixa = await request(app)
      .patch(`/api/v1/usuarios/${admin._id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ papel: 'membro' });
    expect(rebaixa.status).toBe(400);
    expect(rebaixa.body.error.code).toBe('OPERACAO_INVALIDA');
  });

  it('trocar a senha de outro usuário encerra os tokens dele', async () => {
    const tokenAntigo = await tokenDe('membro@casa.test');

    const res = await request(app)
      .patch(`/api/v1/usuarios/${membro._id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ senha: 'nova-senha-456' });
    expect(res.status).toBe(200);
    expect(res.body.senhaHash).toBeUndefined();

    const usaAntigo = await request(app)
      .get('/api/v1/tipos-prestador')
      .set('Authorization', `Bearer ${tokenAntigo}`);
    expect(usaAntigo.status).toBe(401);

    expect((await login('membro@casa.test')).status).toBe(401);
    expect((await login('membro@casa.test', 'nova-senha-456')).status).toBe(200);
  });

  it('id inválido devolve 400 e id inexistente devolve 404', async () => {
    const invalido = await request(app)
      .get('/api/v1/usuarios/nao-e-id')
      .set('Authorization', `Bearer ${tokenAdmin}`);
    expect(invalido.status).toBe(400);

    const inexistente = await request(app)
      .get('/api/v1/usuarios/665000000000000000000000')
      .set('Authorization', `Bearer ${tokenAdmin}`);
    expect(inexistente.status).toBe(404);
  });

  it('não existe DELETE de usuário', async () => {
    const res = await request(app)
      .delete(`/api/v1/usuarios/${membro._id}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(404);
  });
});
