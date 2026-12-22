import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { estadoBanco } from './db/mongoose.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { notFound } from './middlewares/notFound.js';

// Monta o Express sem chamar listen(). Os testes importam este arquivo.
export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS }));
app.use(pinoHttp({ logger }));
app.use(express.json({ limit: '100kb' }));

// Sem autenticação. Todas as outras rotas exigirão Bearer token.
app.get('/health', (req, res) => {
  res.json({ ok: true, banco: estadoBanco() });
});

// As rotas de /api/v1 entram aqui conforme os módulos forem criados.

app.use(notFound);
app.use(errorHandler);
