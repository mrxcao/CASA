import { z } from 'zod';
import { idZod } from '../../shared/schemas/identificador.js';

export const criarEspecialidadeSchema = z
  .object({
    nome: z.string().trim().min(1).max(100),
    tipo: idZod,
    descricao: z.string().trim().max(500).optional(),
  })
  .strict();

// O tipo não muda depois de criada: prestadores usam a especialidade junto com o tipo.
export const atualizarEspecialidadeSchema = criarEspecialidadeSchema
  .omit({ tipo: true })
  .extend({ ativo: z.boolean() })
  .partial();
