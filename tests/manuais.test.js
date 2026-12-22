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
import { mp4, pdf, png } from './helpers/arquivos.js';

let token;
let produtoId;

beforeAll(async () => {
  await iniciarBancoTeste();
  const usuario = await Usuario.create({
    nome: 'Teste',
    email: 'manuais@casa.test',
    papel: 'membro',
    senhaHash: await hashSenha('senha-forte-123'),
  });
  token = await emitirToken({
    usuario: usuario._id,
    papel: 'membro',
    tipo: 'sessao',
    nome: 'teste',
  });
  const produto = await api('post', '/api/v1/produtos', { nome: 'Inversor solar' });
  produtoId = produto.body._id;
});

afterAll(pararBanco);

const api = (metodo, caminho, corpo) => {
  const req = request(app)
    [metodo](caminho)
    .set({ Authorization: `Bearer ${token}` });
  return corpo === undefined ? req : req.send(corpo);
};

async function criarManual(titulo = 'Manual do inversor') {
  const res = await api('post', '/api/v1/manuais', { produto: produtoId, titulo });
  return res.body._id;
}

describe('manual e conteúdo', () => {
  it('cria manual vinculado a produto existente', async () => {
    const res = await api('post', '/api/v1/manuais', { produto: produtoId, titulo: 'Instalação' });
    expect(res.status).toBe(201);
    expect(res.body.conteudo).toEqual([]);
  });

  it('produto inexistente devolve 400 REFERENCIA_INVALIDA', async () => {
    const res = await api('post', '/api/v1/manuais', {
      produto: '000000000000000000000009',
      titulo: 'Órfão',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('REFERENCIA_INVALIDA');
  });

  it('mistura texto, link e arquivos no mesmo campo conteudo', async () => {
    const id = await criarManual('Misto');

    const texto = await api('post', `/api/v1/manuais/${id}/conteudo`, {
      tipo: 'texto',
      texto: 'Desligue o disjuntor antes de começar.',
    });
    expect(texto.status).toBe(201);

    const link = await api('post', `/api/v1/manuais/${id}/conteudo`, {
      tipo: 'link',
      url: 'https://www.youtube.com/watch?v=exemplo',
    });
    expect(link.status).toBe(201);

    const pdfRes = await request(app)
      .post(`/api/v1/manuais/${id}/conteudo/arquivo`)
      .set({ Authorization: `Bearer ${token}` })
      .field('tipo', 'pdf')
      .attach('arquivo', pdf(100), 'manual.pdf');
    expect(pdfRes.status).toBe(201);

    const video = await request(app)
      .post(`/api/v1/manuais/${id}/conteudo/arquivo`)
      .set({ Authorization: `Bearer ${token}` })
      .field('tipo', 'video')
      .attach('arquivo', mp4(), 'passo.mp4');
    expect(video.status).toBe(201);

    const busca = await api('get', `/api/v1/manuais/${id}`);
    expect(busca.body.conteudo.map((c) => c.tipo)).toEqual(['texto', 'link', 'pdf', 'video']);
  });

  it('link sem https devolve 400', async () => {
    const id = await criarManual('Link inseguro');
    const res = await api('post', `/api/v1/manuais/${id}/conteudo`, {
      tipo: 'link',
      url: 'http://exemplo.com/manual',
    });
    expect(res.status).toBe(400);
  });

  it('tipo declarado diferente do conteúdo devolve 415', async () => {
    const id = await criarManual('Tipo errado');
    const res = await request(app)
      .post(`/api/v1/manuais/${id}/conteudo/arquivo`)
      .set({ Authorization: `Bearer ${token}` })
      .field('tipo', 'imagem')
      .attach('arquivo', pdf(100), 'manual.pdf');
    expect(res.status).toBe(415);
  });

  it('remover item apaga também o arquivo do disco', async () => {
    const id = await criarManual('Remover item');
    const envio = await request(app)
      .post(`/api/v1/manuais/${id}/conteudo/arquivo`)
      .set({ Authorization: `Bearer ${token}` })
      .field('tipo', 'pdf')
      .attach('arquivo', pdf(50), 'remover.pdf');
    expect(envio.status).toBe(201);

    const manual = await api('get', `/api/v1/manuais/${id}`);
    const item = manual.body.conteudo[0];
    const caminho = path.join(env.UPLOAD_DIR, item.arquivo.chave);
    expect(fs.existsSync(caminho)).toBe(true);

    const res = await api('delete', `/api/v1/manuais/${id}/conteudo/${item._id}`);
    expect(res.status).toBe(204);
    expect(fs.existsSync(caminho)).toBe(false);
  });

  it('exclusão física do manual apaga conteúdo, imagens e arquivos', async () => {
    const id = await criarManual('Excluir tudo');
    const pdfRes = await request(app)
      .post(`/api/v1/manuais/${id}/conteudo/arquivo`)
      .set({ Authorization: `Bearer ${token}` })
      .field('tipo', 'pdf')
      .attach('arquivo', pdf(50), 'tudo.pdf');
    const img = await request(app)
      .post(`/api/v1/manuais/${id}/imagens`)
      .set({ Authorization: `Bearer ${token}` })
      .attach('arquivo', png(), 'capa.png');

    const caminhoPdf = path.join(env.UPLOAD_DIR, pdfRes.body.chave);
    const caminhoImg = path.join(env.UPLOAD_DIR, img.body.chave);
    expect(fs.existsSync(caminhoPdf)).toBe(true);
    expect(fs.existsSync(caminhoImg)).toBe(true);

    const res = await api('delete', `/api/v1/manuais/${id}`);
    expect(res.status).toBe(204);
    expect(fs.existsSync(caminhoPdf)).toBe(false);
    expect(fs.existsSync(caminhoImg)).toBe(false);
    expect((await api('get', `/api/v1/manuais/${id}`)).status).toBe(404);
  });

  it('lista filtrada por produto', async () => {
    await criarManual('Filtrado');
    const res = await api('get', `/api/v1/manuais?produto=${produtoId}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every((m) => m.produto === produtoId)).toBe(true);
  });
});
