import os from 'node:os';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Variáveis de teste. Nenhum teste usa o banco real nem a pasta de uploads real.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://127.0.0.1:27017',
      MONGODB_DB: 'CASA_TESTE',
      JWT_SECRET: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
      CORS_ORIGINS: 'http://localhost:5173',
      UPLOAD_DIR: path.join(os.tmpdir(), 'casa-api-testes'),
      LOG_LEVEL: 'silent',
    },
  },
});
