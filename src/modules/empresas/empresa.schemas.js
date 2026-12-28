import { z } from 'zod';
import { cnpjZod, contatoZod } from '../../shared/schemas/contato.js';
import { enderecoZod } from '../../shared/schemas/endereco.js';

const base = z
  .object({
    nome: z.string().trim().min(1).max(150),
    razaoSocial: z.string().trim().max(200).optional(),
    // null na atualização remove o CNPJ.
    cnpj: cnpjZod.nullable().optional(),
    papeis: z
      .array(z.enum(['prestadora', 'fabricante', 'assistencia']))
      .max(3)
      .optional(),
    contato: contatoZod.optional(),
    endereco: enderecoZod.optional(),
    observacoes: z.string().trim().max(2000).optional(),
  })
  .strict();

export const criarEmpresaSchema = base;
export const atualizarEmpresaSchema = base.extend({ ativo: z.boolean() }).partial();
