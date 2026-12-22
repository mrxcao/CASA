import mongoose from 'mongoose';
import { z } from 'zod';

// Mongoose: regras que ficam gravadas no banco.
export const enderecoSchema = new mongoose.Schema(
  {
    cep: { type: String, match: /^\d{8}$/ },
    logradouro: { type: String, trim: true },
    numero: { type: String, trim: true },
    complemento: { type: String, trim: true },
    bairro: { type: String, trim: true },
    cidade: { type: String, trim: true },
    uf: { type: String, match: /^[A-Z]{2}$/, uppercase: true },
  },
  { _id: false },
);

// zod: regras da entrada da API.
export const enderecoZod = z
  .object({
    cep: z
      .string()
      .trim()
      .regex(/^\d{8}$/, 'CEP deve ter 8 dígitos')
      .optional(),
    logradouro: z.string().trim().max(200).optional(),
    numero: z.string().trim().max(20).optional(),
    complemento: z.string().trim().max(100).optional(),
    bairro: z.string().trim().max(100).optional(),
    cidade: z.string().trim().max(100).optional(),
    uf: z
      .string()
      .trim()
      .regex(/^[A-Za-z]{2}$/, 'UF deve ter 2 letras')
      .transform((v) => v.toUpperCase())
      .optional(),
  })
  .strict();
