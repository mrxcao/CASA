import { defineConfig } from 'vitest/config';

// Variáveis de teste. Nenhum teste usa o banco real: a conexão só é feita em server.js.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://127.0.0.1:27017',
      MONGODB_DB: 'CASA_TESTE',
      JWT_SECRET: 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres',
      CORS_ORIGINS: 'http://localhost:5173',
      LOG_LEVEL: 'silent',
    },
  },
});
