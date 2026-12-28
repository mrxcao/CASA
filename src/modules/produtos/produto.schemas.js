import { z } from 'zod';
import { idZod } from '../../shared/schemas/identificador.js';

const base = z
  .object({
    nome: z.string().trim().min(1).max(150),
    categoria: z.string().trim().max(60).optional(),
    marca: z.string().trim().max(60).optional(),
    modelo: z.string().trim().max(60).optional(),
    numeroSerie: z.string().trim().max(60).optional(),
    // null na atualização remove o vínculo.
    fabricante: idZod.nullable().optional(),
    loja: idZod.nullable().optional(),
    dataCompra: z.coerce.date().nullable().optional(),
    valorCentavos: z.number().int().min(0).nullable().optional(),
    garantiaAte: z.coerce.date().nullable().optional(),
    comodo: z.string().trim().max(60).optional(),
    observacoes: z.string().trim().max(2000).optional(),
  })
  .strict();

export const criarProdutoSchema = base;
export const atualizarProdutoSchema = base.extend({ ativo: z.boolean() }).partial();

// Filtro da listagem de garantias: vencem até a data informada (padrão: 30 dias).
export const garantiasSchema = z
  .object({
    ate: z.coerce.date().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  })
  .strict();
