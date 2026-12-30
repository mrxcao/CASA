import mongoose from 'mongoose';
import { z } from 'zod';

const TIPOS_TELEFONE = ['celular', 'fixo', 'whatsapp', 'comercial'];

const telefoneSchema = new mongoose.Schema(
  {
    tipo: { type: String, enum: TIPOS_TELEFONE, required: true },
    numero: { type: String, match: /^\+\d{10,15}$/, required: true },
  },
  { _id: false },
);

export const contatoSchema = new mongoose.Schema(
  {
    telefones: [telefoneSchema],
    email: { type: String, trim: true, lowercase: true },
    site: { type: String, trim: true },
    instagram: { type: String, trim: true },
  },
  { _id: false },
);

const telefoneZod = z
  .object({
    tipo: z.enum(TIPOS_TELEFONE),
    // Espaços, traços, pontos e parênteses são só formatação: saem antes de validar o E.164.
    numero: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s().-]/g, ''))
      .pipe(z.string().regex(/^\+\d{10,15}$/, 'Telefone deve estar em E.164, ex.: +5519999999999')),
  })
  .strict();

// Aceita o site sem esquema (ex.: amazon.com.br) e grava com https://.
const siteZod = z
  .string()
  .trim()
  .max(200)
  .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
  .pipe(z.url());

export const contatoZod = z
  .object({
    telefones: z.array(telefoneZod).max(10).optional(),
    email: z.email().optional(),
    site: siteZod.optional(),
    instagram: z.string().trim().max(100).optional(),
  })
  .strict();

// CNPJ com 14 dígitos (sem pontuação). Opcional nos cadastros.
export const cnpjZod = z
  .string()
  .trim()
  .regex(/^\d{14}$/, 'CNPJ deve ter 14 dígitos');
