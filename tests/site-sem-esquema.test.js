import { describe, it, expect } from 'vitest';
import { criarLojaSchema } from '../src/modules/lojas/loja.schemas.js';

// Sem os testes de HTTP: o schema é o que decide se o site é aceito.
describe('site sem esquema', () => {
  it('aceita domínio puro e grava com https://', () => {
    const dados = criarLojaSchema.parse({
      nome: 'Amazon',
      online: true,
      contato: { site: 'amazon.com.br' },
    });
    expect(dados.contato.site).toBe('https://amazon.com.br');
  });

  it('mantém o site quando já vem com https://', () => {
    const dados = criarLojaSchema.parse({
      nome: 'Loja',
      online: true,
      contato: { site: 'https://loja.com.br' },
    });
    expect(dados.contato.site).toBe('https://loja.com.br');
  });

  it('recusa texto que não é endereço', () => {
    expect(() =>
      criarLojaSchema.parse({ nome: 'X', online: true, contato: { site: 'não é site' } }),
    ).toThrow();
  });
});
