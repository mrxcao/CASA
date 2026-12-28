import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { Usuario } from '../src/modules/usuarios/usuario.model.js';
import { emitirToken } from '../src/modules/tokens/token.service.js';
import { hashSenha } from '../src/shared/senha.js';
import { iniciarBancoTeste, pararBanco } from './helpers/banco.js';

let token;

beforeAll(async () => {
  await iniciarBancoTeste();
  const usuario = await Usuario.create({
    nome: 'Teste',
    email: 'cadastros@casa.test',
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

const auth = () => ({ Authorization: `Bearer ${token}` });

describe('sem autenticação', () => {
  it('tipos, empresas e lojas exigem token', async () => {
    for (const rota of ['/api/v1/tipos-prestador', '/api/v1/empresas', '/api/v1/lojas']) {
      const res = await request(app).get(rota);
      expect(res.status).toBe(401);
    }
  });
});

describe('tipos de prestador', () => {
  it('cria, lista, busca, atualiza e desativa', async () => {
    const criado = await request(app)
      .post('/api/v1/tipos-prestador')
      .set(auth())
      .send({ nome: 'Eletricista', atendeNaCasa: true });
    expect(criado.status).toBe(201);
    expect(criado.body.ativo).toBe(true);
    const id = criado.body._id;

    const lista = await request(app).get('/api/v1/tipos-prestador?q=eletric').set(auth());
    expect(lista.body.total).toBe(1);

    const busca = await request(app).get(`/api/v1/tipos-prestador/${id}`).set(auth());
    expect(busca.body.nome).toBe('Eletricista');

    const atualiza = await request(app)
      .patch(`/api/v1/tipos-prestador/${id}`)
      .set(auth())
      .send({ descricao: 'Instalações e reparos' });
    expect(atualiza.body.descricao).toBe('Instalações e reparos');

    const desativa = await request(app).delete(`/api/v1/tipos-prestador/${id}`).set(auth());
    expect(desativa.status).toBe(204);

    const ativos = await request(app).get('/api/v1/tipos-prestador').set(auth());
    expect(ativos.body.data.some((t) => t._id === id)).toBe(false);
    const inativos = await request(app).get('/api/v1/tipos-prestador?ativo=false').set(auth());
    expect(inativos.body.data.some((t) => t._id === id)).toBe(true);
  });

  it('nome duplicado devolve 409', async () => {
    await request(app).post('/api/v1/tipos-prestador').set(auth()).send({ nome: 'Dentista' });
    const res = await request(app)
      .post('/api/v1/tipos-prestador')
      .set(auth())
      .send({ nome: 'Dentista' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
  });

  it('campo desconhecido e nome vazio devolvem 400', async () => {
    const extra = await request(app)
      .post('/api/v1/tipos-prestador')
      .set(auth())
      .send({ nome: 'X', campoInvalido: 1 });
    expect(extra.status).toBe(400);

    const vazio = await request(app)
      .post('/api/v1/tipos-prestador')
      .set(auth())
      .send({ nome: '  ' });
    expect(vazio.status).toBe(400);
    expect(vazio.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('id inválido devolve 400 e id inexistente devolve 404', async () => {
    const invalido = await request(app).get('/api/v1/tipos-prestador/abc').set(auth());
    expect(invalido.status).toBe(400);
    expect(invalido.body.error.code).toBe('ID_INVALIDO');

    const inexistente = await request(app)
      .get('/api/v1/tipos-prestador/000000000000000000000000')
      .set(auth());
    expect(inexistente.status).toBe(404);
  });
});

describe('CNPJ opcional e único quando presente', () => {
  it('empresas: várias sem CNPJ podem coexistir; CNPJ repetido dá 409', async () => {
    const a = await request(app).post('/api/v1/empresas').set(auth()).send({ nome: 'Empresa A' });
    const b = await request(app).post('/api/v1/empresas').set(auth()).send({ nome: 'Empresa B' });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);

    const comCnpj = await request(app)
      .post('/api/v1/empresas')
      .set(auth())
      .send({ nome: 'Empresa C', cnpj: '12345678000199' });
    expect(comCnpj.status).toBe(201);

    const repetido = await request(app)
      .post('/api/v1/empresas')
      .set(auth())
      .send({ nome: 'Empresa D', cnpj: '12345678000199' });
    expect(repetido.status).toBe(409);
  });

  it('empresas: CNPJ inválido devolve 400 e null na atualização remove o CNPJ', async () => {
    const invalido = await request(app)
      .post('/api/v1/empresas')
      .set(auth())
      .send({ nome: 'Empresa E', cnpj: '123' });
    expect(invalido.status).toBe(400);

    const criada = await request(app)
      .post('/api/v1/empresas')
      .set(auth())
      .send({ nome: 'Empresa F', cnpj: '98765432000100' });
    const removida = await request(app)
      .patch(`/api/v1/empresas/${criada.body._id}`)
      .set(auth())
      .send({ cnpj: null });
    expect(removida.status).toBe(200);
    expect(removida.body.cnpj).toBeUndefined();
  });

  it('lojas: várias sem CNPJ podem coexistir; CNPJ repetido dá 409', async () => {
    const a = await request(app)
      .post('/api/v1/lojas')
      .set(auth())
      .send({ nome: 'Loja online 1', online: true });
    const b = await request(app)
      .post('/api/v1/lojas')
      .set(auth())
      .send({ nome: 'Loja online 2', online: true });
    expect(a.status).toBe(201);
    expect(b.status).toBe(201);

    const c = await request(app)
      .post('/api/v1/lojas')
      .set(auth())
      .send({ nome: 'Loja X', online: true, cnpj: '11222333000181' });
    expect(c.status).toBe(201);
    const d = await request(app)
      .post('/api/v1/lojas')
      .set(auth())
      .send({ nome: 'Loja Y', online: true, cnpj: '11222333000181' });
    expect(d.status).toBe(409);
  });
});

describe('lojas: endereço obrigatório só em loja física', () => {
  it('loja física sem endereço devolve 400', async () => {
    const res = await request(app).post('/api/v1/lojas').set(auth()).send({ nome: 'Loja física' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].campo).toBe('endereco');
  });

  it('loja física com endereço é criada', async () => {
    const res = await request(app)
      .post('/api/v1/lojas')
      .set(auth())
      .send({
        nome: 'Mercado do bairro',
        endereco: { cep: '13010000', cidade: 'Campinas', uf: 'sp' },
      });
    expect(res.status).toBe(201);
    expect(res.body.endereco.uf).toBe('SP');
  });
});

describe('contato', () => {
  it('telefone fora do formato E.164 devolve 400', async () => {
    const res = await request(app)
      .post('/api/v1/empresas')
      .set(auth())
      .send({
        nome: 'Com telefone',
        contato: { telefones: [{ tipo: 'celular', numero: '19 9999' }] },
      });
    expect(res.status).toBe(400);
  });
});

describe('reativação', () => {
  it('tipo desativado volta a ficar ativo com PATCH ativo true', async () => {
    const criado = await request(app)
      .post('/api/v1/tipos-prestador')
      .set(auth())
      .send({ nome: 'Pintor' });
    const id = criado.body._id;
    await request(app).delete(`/api/v1/tipos-prestador/${id}`).set(auth());

    const reativado = await request(app)
      .patch(`/api/v1/tipos-prestador/${id}`)
      .set(auth())
      .send({ ativo: true });
    expect(reativado.status).toBe(200);
    expect(reativado.body.ativo).toBe(true);
  });

  it('nome de tipo desativado continua ocupado: criar outro igual devolve 409', async () => {
    const criado = await request(app)
      .post('/api/v1/tipos-prestador')
      .set(auth())
      .send({ nome: 'Jardineiro' });
    await request(app).delete(`/api/v1/tipos-prestador/${criado.body._id}`).set(auth());

    const repetido = await request(app)
      .post('/api/v1/tipos-prestador')
      .set(auth())
      .send({ nome: 'Jardineiro' });
    expect(repetido.status).toBe(409);
  });
});
