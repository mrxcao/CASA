import { z } from 'zod';

export const criarTipoCalendarioSchema = z
  .object({
    nome: z.string().trim().min(1).max(100),
    vinculo: z.enum(['prestador', 'produto', 'nenhum']).optional(),
    descricao: z.string().trim().max(500).optional(),
  })
  .strict();

// O vínculo não muda depois de criado: lançamentos já existentes dependem dele.
export const atualizarTipoCalendarioSchema = criarTipoCalendarioSchema
  .omit({ vinculo: true })
  .extend({ ativo: z.boolean() })
  .partial();
