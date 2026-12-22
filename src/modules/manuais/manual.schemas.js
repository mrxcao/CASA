import { z } from 'zod';
import { idZod } from '../../shared/schemas/identificador.js';

const urlHttps = z
  .string()
  .trim()
  .max(2000)
  .regex(/^https:\/\/\S+$/, 'URL deve começar com https://');

export const criarManualSchema = z
  .object({
    produto: idZod,
    titulo: z.string().trim().min(1).max(150),
  })
  .strict();

export const atualizarManualSchema = criarManualSchema.partial();

// Itens sem arquivo: texto e link. Arquivos entram pela rota de upload.
export const itemTextoSchema = z
  .object({
    tipo: z.literal('texto'),
    texto: z.string().trim().min(1).max(20000),
  })
  .strict();

export const itemLinkSchema = z
  .object({
    tipo: z.literal('link'),
    url: urlHttps,
  })
  .strict();

export const itemJsonSchema = z.discriminatedUnion('tipo', [itemTextoSchema, itemLinkSchema]);

// Arquivo enviado: o tipo declarado tem que bater com o conteúdo.
export const tipoArquivoSchema = z.object({ tipo: z.enum(['pdf', 'imagem', 'video']) }).strict();

export const listarManuaisSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    produto: idZod.optional(),
  })
  .strict();
