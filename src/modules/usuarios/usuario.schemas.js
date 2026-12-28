import { z } from 'zod';

const papelSchema = z.enum(['admin', 'membro']);

// Criação feita por um admin. Não existe cadastro público.
export const criarUsuarioSchema = z
  .object({
    nome: z.string().trim().min(1).max(100),
    email: z.string().trim().toLowerCase().pipe(z.email()),
    senha: z.string().min(8).max(200),
    papel: papelSchema.optional(),
  })
  .strict();

// Todos os campos são opcionais, mas ao menos um precisa vir.
export const atualizarUsuarioSchema = z
  .object({
    nome: z.string().trim().min(1).max(100).optional(),
    email: z.string().trim().toLowerCase().pipe(z.email()).optional(),
    senha: z.string().min(8).max(200).optional(),
    papel: papelSchema.optional(),
    ativo: z.boolean().optional(),
  })
  .strict()
  .refine((dados) => Object.keys(dados).length > 0, 'Informe ao menos um campo');
