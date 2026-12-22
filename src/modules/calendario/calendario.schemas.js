import { z } from 'zod';
import { idZod } from '../../shared/schemas/identificador.js';

const base = z
  .object({
    tipo: z.enum(['visita', 'compra']),
    entrada: z.coerce.date(),
    saida: z.coerce.date().nullable().optional(),
    // null na atualização remove o vínculo.
    prestador: idZod.nullable().optional(),
    produto: idZod.nullable().optional(),
    loja: idZod.nullable().optional(),
    titulo: z.string().trim().max(150).optional(),
    descricao: z.string().trim().max(2000).optional(),
    valorCentavos: z.number().int().min(0).nullable().optional(),
    status: z.enum(['agendado', 'realizado', 'cancelado']).optional(),
  })
  .strict();

export const criarCalendarioSchema = base;
export const atualizarCalendarioSchema = base.partial();

// Filtro de período sobre a data de entrada: ?de=2026-12-01&ate=2026-12-31
export const listarCalendarioSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    de: z.coerce.date().optional(),
    ate: z.coerce.date().optional(),
    tipo: z.enum(['visita', 'compra']).optional(),
  })
  .strict();
