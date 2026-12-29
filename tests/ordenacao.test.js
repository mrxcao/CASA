import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { TipoPrestador } from '../src/modules/tiposPrestador/tipoPrestador.model.js';
import { listarPaginado } from '../src/utils/listagem.js';
import { iniciarBancoTeste, pararBanco } from './helpers/banco.js';

describe('ordenação alfabética das listas', () => {
  beforeAll(async () => {
    await iniciarBancoTeste();
    await TipoPrestador.create([
      { nome: 'Chaleira' },
      { nome: 'Câmera' },
      { nome: 'arte' },
      { nome: 'Ana' },
    ]);
  });

  afterAll(pararBanco);

  it('ignora acento e maiúscula: Câmera vem antes de Chaleira', async () => {
    const res = await listarPaginado(TipoPrestador, {}, { page: 1, limit: 10 });
    expect(res.data.map((d) => d.nome)).toEqual(['Ana', 'arte', 'Câmera', 'Chaleira']);
  });
});
