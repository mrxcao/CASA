import { z } from 'zod';

export const criarTokenSchema = z
  .object({
    nome: z.string().trim().min(1).max(100),
    aplicacao: z.string().trim().min(1).max(100),
  })
  .strict();

export const listarTokensSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
