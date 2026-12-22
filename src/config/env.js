import { z } from 'zod';

// Lê e valida process.env no boot. Se algo estiver errado, a aplicação não sobe.
const esquema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  // 127.0.0.1: só o proxy da VPS alcança a API. Mude só se precisar de acesso direto.
  HOST: z.string().min(1).default('127.0.0.1'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI é obrigatória'),
  MONGODB_DB: z.string().min(1).default('CASA'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET precisa ter pelo menos 32 caracteres'),
  CORS_ORIGINS: z.string().default(''),
  UPLOAD_DIR: z.string().min(1).default('./uploads'),
  UPLOAD_MAX_MB: z.coerce.number().positive().default(20),
  UPLOAD_VIDEO_MAX_MB: z.coerce.number().positive().default(200),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

const resultado = esquema.safeParse(process.env);

if (!resultado.success) {
  // Mostra só o nome da variável e o motivo, nunca o valor (pode ser segredo).
  const linhas = resultado.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
  console.error(`Configuração inválida:\n${linhas.join('\n')}`);
  process.exit(1);
}

const dados = resultado.data;

export const env = Object.freeze({
  ...dados,
  CORS_ORIGINS: dados.CORS_ORIGINS.split(',')
    .map((origem) => origem.trim())
    .filter(Boolean),
});
