import { z } from 'zod';
import { contatoZod } from '../../shared/schemas/contato.js';
import { enderecoZod } from '../../shared/schemas/endereco.js';
import { idZod } from '../../shared/schemas/identificador.js';

const base = z
  .object({
    nome: z.string().trim().min(1).max(150),
    tipos: z.array(idZod).min(1, 'Informe ao menos um tipo').max(10),
    // null na atualização remove o vínculo.
    empresa: idZod.nullable().optional(),
    // Conferido no service: cada uma precisa pertencer a um dos tipos. [] remove todas.
    especialidades: z.array(idZod).max(20).optional(),
    registroProfissional: z
      .object({
        conselho: z.string().trim().max(20).optional(),
        numero: z.string().trim().max(30).optional(),
        uf: z
          .string()
          .trim()
          .regex(/^[A-Za-z]{2}$/, 'UF deve ter 2 letras')
          .transform((v) => v.toUpperCase())
          .optional(),
      })
      .strict()
      .optional(),
    contato: contatoZod.optional(),
    endereco: enderecoZod.optional(),
    nota: z.number().int().min(1).max(5).nullable().optional(),
    observacoes: z.string().trim().max(2000).optional(),
  })
  .strict();

export const criarPrestadorSchema = base;
export const atualizarPrestadorSchema = base.extend({ ativo: z.boolean() }).partial();
