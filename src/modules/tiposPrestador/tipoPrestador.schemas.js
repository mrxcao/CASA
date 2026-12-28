import { z } from 'zod';

export const criarTipoPrestadorSchema = z
  .object({
    nome: z.string().trim().min(1).max(100),
    atendeNaCasa: z.boolean().optional(),
    descricao: z.string().trim().max(500).optional(),
  })
  .strict();

export const atualizarTipoPrestadorSchema = criarTipoPrestadorSchema
  .extend({ ativo: z.boolean() })
  .partial();
