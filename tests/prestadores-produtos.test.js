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
    email: 'prestadores@casa.test',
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
const api = (metodo, caminho, corpo) => {
  const req = request(app)[metodo](caminho).set(auth());
  return corpo === undefined ? req : req.send(corpo);
};

async function criarTipo(nome) {
  const res = await api('post', '/api/v1/tipos-prestador', { nome });
  return res.body._id;
}

describe('prestadores', () => {
  it('exige pelo menos um tipo', async () => {
    const res = await api('post', '/api/v1/prestadores', { nome: 'Sem tipo', tipos: [] });
    expect(res.status).toBe(400);
  });

  it('tipo inexistente devolve 400 REFERENCIA_INVALIDA', async () => {
    const res = await api('post', '/api/v1/prestadores', {
      nome: 'Fantasma',
      tipos: ['000000000000000000000001'],
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('REFERENCIA_INVALIDA');
  });

  it('cria com tipo válido, registro profissional e nota', async () => {
    const tipoId = await criarTipo('Dentista');
    const res = await api('post', '/api/v1/prestadores', {
      nome: 'Dra. Ana',
      tipos: [tipoId],
      registroProfissional: { conselho: 'CRO', numero: '12345', uf: 'sp' },
      nota: 5,
    });

    expect(res.status).toBe(201);
    expect(res.body.registroProfissional.uf).toBe('SP');
    expect(res.body.nota).toBe(5);
  });

  it('nota fora de 1 a 5 devolve 400', async () => {
    const tipoId = await criarTipo('Contador');
    const res = await api('post', '/api/v1/prestadores', {
      nome: 'Nota 6',
      tipos: [tipoId],
      nota: 6,
    });
    expect(res.status).toBe(400);
  });

  it('atualiza tipos e remove vínculo com empresa (null)', async () => {
    const tipoId = await criarTipo('Encanador');
    const empresa = await api('post', '/api/v1/empresas', { nome: 'Hidro Ltda' });
    const prestador = await api('post', '/api/v1/prestadores', {
      nome: 'Seu José',
      tipos: [tipoId],
      empresa: empresa.body._id,
    });
    expect(prestador.body.empresa).toBe(empresa.body._id);

    const semEmpresa = await api('patch', `/api/v1/prestadores/${prestador.body._id}`, {
      empresa: null,
    });
    expect(semEmpresa.status).toBe(200);
    expect(semEmpresa.body.empresa).toBeUndefined();
  });

  it('desativa (exclusão lógica)', async () => {
    const tipoId = await criarTipo('Pintor');
    const criado = await api('post', '/api/v1/prestadores', { nome: 'Pedro', tipos: [tipoId] });
    const res = await api('delete', `/api/v1/prestadores/${criado.body._id}`);
    expect(res.status).toBe(204);

    const busca = await api('get', `/api/v1/prestadores/${criado.body._id}`);
    expect(busca.body.ativo).toBe(false);
  });
});

describe('produtos', () => {
  it('cria produto com valor em centavos inteiro', async () => {
    const res = await api('post', '/api/v1/produtos', {
      nome: 'Geladeira da cozinha',
      categoria: 'eletrodoméstico',
      valorCentavos: 379900,
      dataCompra: '2026-03-10',
      garantiaAte: '2028-03-10T00:00:00.000Z',
    });

    expect(res.status).toBe(201);
    expect(res.body.valorCentavos).toBe(379900);
    expect(res.body.garantiaAte).toBe('2028-03-10T00:00:00.000Z');
  });

  it('valor com centavos fracionados devolve 400', async () => {
    const res = await api('post', '/api/v1/produtos', { nome: 'Fogão', valorCentavos: 1999.5 });
    expect(res.status).toBe(400);
  });

  it('fabricante e loja inexistentes devolvem 400', async () => {
    const res = await api('post', '/api/v1/produtos', {
      nome: 'Forno',
      loja: '000000000000000000000002',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('REFERENCIA_INVALIDA');
  });

  it('lista garantias que vencem até a data informada, em ordem de vencimento', async () => {
    const proximo = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
    const distante = new Date(Date.now() + 400 * 24 * 60 * 60 * 1000);
    const vencida = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await api('post', '/api/v1/produtos', {
      nome: 'Vence logo',
      garantiaAte: proximo.toISOString(),
    });
    await api('post', '/api/v1/produtos', {
      nome: 'Vence longe',
      garantiaAte: distante.toISOString(),
    });
    await api('post', '/api/v1/produtos', {
      nome: 'Já venceu',
      garantiaAte: vencida.toISOString(),
    });

    const padrao = await api('get', '/api/v1/produtos/garantias');
    const nomes = padrao.body.data.map((p) => p.nome);
    expect(nomes).toContain('Vence logo');
    expect(nomes).not.toContain('Vence longe');
    expect(nomes).not.toContain('Já venceu');

    const ate = new Date(Date.now() + 500 * 24 * 60 * 60 * 1000).toISOString();
    const amplo = await api('get', `/api/v1/produtos/garantias?ate=${encodeURIComponent(ate)}`);
    const amplaNomes = amplo.body.data.map((p) => p.nome);
    expect(amplaNomes).toContain('Vence longe');
    expect(amplaNomes.indexOf('Vence logo')).toBeLessThan(amplaNomes.indexOf('Vence longe'));
  });

  it('busca por nome com ?q=', async () => {
    const res = await api('get', '/api/v1/produtos?q=geladeira');
    expect(res.status).toBe(200);
    expect(res.body.data.every((p) => /geladeira/i.test(p.nome))).toBe(true);
  });
});

describe('pessoas de uma empresa', () => {
  it('?empresa= lista só os prestadores vinculados àquela empresa', async () => {
    const tipoId = await criarTipo('Contador da sociedade');
    const empresa = await api('post', '/api/v1/empresas', { nome: 'Escritório Filtro' });
    const outra = await api('post', '/api/v1/empresas', { nome: 'Outro Escritório Filtro' });
    await api('post', '/api/v1/prestadores', {
      nome: 'Sócia A',
      tipos: [tipoId],
      empresa: empresa.body._id,
    });
    await api('post', '/api/v1/prestadores', {
      nome: 'Sócio B',
      tipos: [tipoId],
      empresa: empresa.body._id,
    });
    await api('post', '/api/v1/prestadores', {
      nome: 'Fora',
      tipos: [tipoId],
      empresa: outra.body._id,
    });

    const res = await api('get', `/api/v1/prestadores?empresa=${empresa.body._id}&limit=100`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((p) => p.nome).sort()).toEqual(['Sócia A', 'Sócio B']);
  });

  it('?empresa= com id inválido devolve 400', async () => {
    const res = await api('get', '/api/v1/prestadores?empresa=abc');
    expect(res.status).toBe(400);
  });
});
