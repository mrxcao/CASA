import { z } from 'zod';

// Query padrão das listas: ?page=1&limit=20&q=texto&ativo=true
export const listaSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    q: z.string().trim().min(1).max(100).optional(),
    ativo: z
      .enum(['true', 'false'])
      .default('true')
      .transform((v) => v === 'true'),
  })
  .strict();

// Escapa o texto digitado para não virar regex perigosa (ReDoS, curinga).
export function regexSegura(texto) {
  return new RegExp(texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

// Ordem de português: ignora acento e maiúscula, então "Câmera" vem antes de "Chaleira".
export const COLACAO_PT = { locale: 'pt', strength: 1 };

export async function listarPaginado(model, filtro, { page, limit }) {
  const [data, total] = await Promise.all([
    model
      .find(filtro)
      .sort({ nome: 1 })
      .collation(COLACAO_PT)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    model.countDocuments(filtro),
  ]);

  return { data, page, limit, total };
}
