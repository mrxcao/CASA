import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'node:fs';
import path from 'node:path';
import { app } from '../src/app.js';
import { env } from '../src/config/env.js';
import { Usuario } from '../src/modules/usuarios/usuario.model.js';
import { emitirToken } from '../src/modules/tokens/token.service.js';
import { hashSenha } from '../src/shared/senha.js';
import { iniciarBancoTeste, pararBanco } from './helpers/banco.js';
import { jpeg, pdf, png, texto } from './helpers/arquivos.js';

let token;
let tipoId;

beforeAll(async () => {
  await iniciarBancoTeste();
  const usuario = await Usuario.create({
    nome: 'Teste',
    email: 'arquivos@casa.test',
    papel: 'membro',
    senhaHash: await hashSenha('senha-forte-123'),
  });
  token = await emitirToken({
    usuario: usuario._id,
    papel: 'membro',
    tipo: 'sessao',
    nome: 'teste',
  });
  const tipo = await api('post', '/api/v1/tipos-prestador', { nome: 'Pedreiro' });
  tipoId = tipo.body._id;
});

afterAll(pararBanco);

const api = (metodo, caminho, corpo) => {
  const req = request(app)
    [metodo](caminho)
    .set({ Authorization: `Bearer ${token}` });
  return corpo === undefined ? req : req.send(corpo);
};

const enviar = (caminho, buffer, nome, campo = 'arquivo') =>
  request(app)
    .post(caminho)
    .set({ Authorization: `Bearer ${token}` })
    .attach(campo, buffer, nome);

describe('imagens', () => {
  it('aceita PNG pelo conteúdo e devolve metadados com chave gerada', async () => {
    const res = await enviar(`/api/v1/tipos-prestador/${tipoId}/imagens`, png(), 'foto.png');

    expect(res.status).toBe(201);
    expect(res.body.chave).toMatch(/\.png$/);
    expect(res.body.nomeOriginal).toBe('foto.png');
    expect(res.body.mime).toBe('image/png');
  });

  it('recusa texto disfarçado de imagem pela extensão (415)', async () => {
    const res = await enviar(`/api/v1/tipos-prestador/${tipoId}/imagens`, texto(), 'falsa.png');

    expect(res.status).toBe(415);
    expect(res.body.error.code).toBe('TIPO_NAO_ACEITO');
  });

  it('download exige token e serve o arquivo com o tipo certo', async () => {
    const envio = await enviar(`/api/v1/tipos-prestador/${tipoId}/imagens`, jpeg(), 'foto.jpg');
    const chave = envio.body.chave;

    const semToken = await request(app).get(`/api/v1/arquivos/${chave}`);
    expect(semToken.status).toBe(401);

    const comToken = await api('get', `/api/v1/arquivos/${chave}`).buffer(true).parse(binario);
    expect(comToken.status).toBe(200);
    expect(comToken.headers['content-type']).toBe('image/jpeg');
    expect(comToken.headers['x-content-type-options']).toBe('nosniff');
  });

  it('chave inválida ou inexistente devolve 404', async () => {
    const inválida = await api('get', '/api/v1/arquivos/..%2Fsegredo.png');
    expect(inválida.status).toBe(404);

    const inexistente = await api(
      'get',
      '/api/v1/arquivos/11111111-1111-1111-1111-111111111111.png',
    );
    expect(inexistente.status).toBe(404);
  });

  it('no máximo 10 imagens por registro (11ª devolve 400)', async () => {
    const criado = await api('post', '/api/v1/tipos-prestador', { nome: 'Limite de fotos' });
    const caminho = `/api/v1/tipos-prestador/${criado.body._id}/imagens`;
    for (let i = 0; i < 10; i++) {
      const res = await enviar(caminho, png(), `f${i}.png`);
      expect(res.status).toBe(201);
    }
    const onze = await enviar(caminho, png(), 'f10.png');
    expect(onze.status).toBe(400);
    expect(onze.body.error.code).toBe('LIMITE_IMAGENS');
  });

  it('remove a imagem do documento e do disco', async () => {
    const envio = await enviar(`/api/v1/tipos-prestador/${tipoId}/imagens`, png(), 'remover.png');
    const chave = envio.body.chave;
    const caminho = path.join(env.UPLOAD_DIR, chave);
    expect(fs.existsSync(caminho)).toBe(true);

    const res = await api('delete', `/api/v1/tipos-prestador/${tipoId}/imagens/${chave}`);
    expect(res.status).toBe(204);
    expect(fs.existsSync(caminho)).toBe(false);
  });

  it('arquivo acima do limite devolve 413', async () => {
    const produto = await api('post', '/api/v1/produtos', { nome: 'Grande demais' });
    const grande = pdf(env.UPLOAD_MAX_MB * 1024 * 1024 + 1024);
    const res = await enviar(
      `/api/v1/produtos/${produto.body._id}/nota-fiscal`,
      grande,
      'nota.pdf',
    );
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('ARQUIVO_GRANDE_DEMAIS');
  });
});

describe('nota fiscal do produto', () => {
  it('envia pdf, substitui por imagem e remove', async () => {
    const produto = await api('post', '/api/v1/produtos', { nome: 'Fogão' });
    const id = produto.body._id;

    const primeira = await enviar(`/api/v1/produtos/${id}/nota-fiscal`, pdf(100), 'nota.pdf');
    expect(primeira.status).toBe(201);
    const antigaCaminho = path.join(env.UPLOAD_DIR, primeira.body.chave);
    expect(fs.existsSync(antigaCaminho)).toBe(true);

    const segunda = await enviar(`/api/v1/produtos/${id}/nota-fiscal`, png(), 'nota.png');
    expect(segunda.status).toBe(201);
    expect(fs.existsSync(antigaCaminho)).toBe(false);

    const removida = await api('delete', `/api/v1/produtos/${id}/nota-fiscal`);
    expect(removida.status).toBe(204);
    const busca = await api('get', `/api/v1/produtos/${id}`);
    expect(busca.body.notaFiscal).toBeUndefined();
  });

  it('envio sem o campo arquivo devolve 400', async () => {
    const produto = await api('post', '/api/v1/produtos', { nome: 'Sem arquivo' });
    const res = await request(app)
      .post(`/api/v1/produtos/${produto.body._id}/nota-fiscal`)
      .set({ Authorization: `Bearer ${token}` })
      .field('outro', 'valor');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('ARQUIVO_AUSENTE');
  });
});

// Lê o download como bytes, sem o supertest tentar interpretar o corpo.
function binario(res, cb) {
  const pedacos = [];
  res.on('data', (d) => pedacos.push(d));
  res.on('end', () => cb(null, Buffer.concat(pedacos)));
}
