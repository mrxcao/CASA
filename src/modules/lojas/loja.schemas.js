import { z } from 'zod';
import { cnpjZod, contatoZod } from '../../shared/schemas/contato.js';
import { enderecoZod } from '../../shared/schemas/endereco.js';

const base = z
  .object({
    nome: z.string().trim().min(1).max(150),
    online: z.boolean().optional(),
    // null na atualização remove o CNPJ.
    cnpj: cnpjZod.nullable().optional(),
    contato: contatoZod.optional(),
    endereco: enderecoZod.optional(),
    observacoes: z.string().trim().max(2000).optional(),
  })
  .strict();

export const criarLojaSchema = base;
export const atualizarLojaSchema = base.extend({ ativo: z.boolean() }).partial();
