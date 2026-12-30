import { describe, it, expect } from 'vitest';
import { criarLojaSchema } from '../src/modules/lojas/loja.schemas.js';

const loja = (numero) => ({
  nome: 'Loja',
  online: true,
  contato: { telefones: [{ tipo: 'comercial', numero }] },
});

describe('telefone', () => {
  it('aceita formatação com espaços, traço e parênteses e grava só E.164', () => {
    const dados = criarLojaSchema.parse(loja('+55 19 3365-5920'));
    expect(dados.contato.telefones[0].numero).toBe('+551933655920');
  });

  it('recusa número que não fica em E.164 depois de limpo', () => {
    expect(() => criarLojaSchema.parse(loja('19 3365-5920'))).toThrow();
  });
});
