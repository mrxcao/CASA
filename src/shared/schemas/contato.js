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
    numero: z
      .string()
      .trim()
      .regex(/^\+\d{10,15}$/, 'Telefone deve estar em E.164, ex.: +5519999999999'),
  })
  .strict();

export const contatoZod = z
  .object({
    telefones: z.array(telefoneZod).max(10).optional(),
    email: z.email().optional(),
    site: z.url().optional(),
    instagram: z.string().trim().max(100).optional(),
  })
  .strict();

// CNPJ com 14 dígitos (sem pontuação). Opcional nos cadastros.
export const cnpjZod = z
  .string()
  .trim()
  .regex(/^\d{14}$/, 'CNPJ deve ter 14 dígitos');
