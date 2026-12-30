import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { estadoBanco, pingBanco } from './db/mongoose.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { notFound } from './middlewares/notFound.js';
import { authMiddleware, exigirPapel } from './middlewares/auth.js';
import authRoutes from './modules/auth/auth.routes.js';
import tokenRoutes from './modules/tokens/token.routes.js';
import usuarioRoutes from './modules/usuarios/usuario.routes.js';
import tipoPrestadorRoutes from './modules/tiposPrestador/tipoPrestador.routes.js';
import tipoCalendarioRoutes from './modules/tiposCalendario/tipoCalendario.routes.js';
import especialidadeRoutes from './modules/especialidades/especialidade.routes.js';
import empresaRoutes from './modules/empresas/empresa.routes.js';
import lojaRoutes from './modules/lojas/loja.routes.js';
import prestadorRoutes from './modules/prestadores/prestador.routes.js';
import produtoRoutes from './modules/produtos/produto.routes.js';
import calendarioRoutes from './modules/calendario/calendario.routes.js';
import manualRoutes from './modules/manuais/manual.routes.js';
import arquivoRoutes from './modules/arquivos/arquivo.routes.js';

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

// Teste de conexão com o banco, sem autenticação. Equivale a "select 1 as OK".
app.get('/health/banco', async (req, res) => {
  try {
    const ok = await pingBanco();
    res.status(ok ? 200 : 503).json({ OK: ok ? 1 : 0 });
  } catch {
    res.status(503).json({ OK: 0, erro: 'banco indisponível' });
  }
});

// Rotas de /api/v1. Tudo exige token, exceto /auth/login (o logout valida o próprio token).
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tokens', authMiddleware, exigirPapel('admin'), tokenRoutes);
app.use('/api/v1/usuarios', authMiddleware, exigirPapel('admin'), usuarioRoutes);
app.use('/api/v1/tipos-prestador', authMiddleware, tipoPrestadorRoutes);
app.use('/api/v1/tipos-calendario', authMiddleware, tipoCalendarioRoutes);
app.use('/api/v1/especialidades', authMiddleware, especialidadeRoutes);
app.use('/api/v1/empresas', authMiddleware, empresaRoutes);
app.use('/api/v1/lojas', authMiddleware, lojaRoutes);
app.use('/api/v1/prestadores', authMiddleware, prestadorRoutes);
app.use('/api/v1/produtos', authMiddleware, produtoRoutes);
app.use('/api/v1/calendario', authMiddleware, calendarioRoutes);
app.use('/api/v1/manuais', authMiddleware, manualRoutes);
app.use('/api/v1/arquivos', authMiddleware, arquivoRoutes);

app.use(notFound);
app.use(errorHandler);
