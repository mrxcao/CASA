import { ZodError } from 'zod';
import { AppError } from '../shared/errors.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

function responder(res, status, code, message, details) {
  const corpo = { error: { code, message } };
  if (details !== undefined) corpo.error.details = details;
  res.status(status).json(corpo);
}

// Express 5 repassa rejeições de async para cá. Quatro parâmetros são obrigatórios.
export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return responder(res, err.status, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    const detalhes = err.issues.map((i) => ({ campo: i.path.join('.'), mensagem: i.message }));
    return responder(res, 400, 'VALIDATION_ERROR', 'Dados inválidos', detalhes);
  }

  // Regras do schema Mongoose (ex.: endereço obrigatório em loja física).
  if (err.name === 'ValidationError') {
    const detalhes = Object.values(err.errors).map((e) => ({ campo: e.path, mensagem: e.message }));
    return responder(res, 400, 'VALIDATION_ERROR', 'Dados inválidos', detalhes);
  }

  if (err.type === 'entity.parse.failed') {
    return responder(res, 400, 'JSON_INVALIDO', 'Corpo JSON inválido');
  }

  if (err.type === 'entity.too.large') {
    return responder(res, 413, 'PAYLOAD_TOO_LARGE', 'Requisição grande demais');
  }

  if (err.name === 'CastError') {
    return responder(res, 400, 'ID_INVALIDO', 'Identificador inválido');
  }

  if (err.code === 11000) {
    return responder(res, 409, 'CONFLICT', 'Registro duplicado');
  }

  // Erro inesperado: loga com stack (sem corpo da requisição) e devolve mensagem genérica.
  logger.error({ err, metodo: req.method, rota: req.originalUrl }, 'erro não tratado');
  const mensagem = env.NODE_ENV === 'production' ? 'Erro interno' : err.message;
  return responder(res, 500, 'INTERNAL_ERROR', mensagem);
}
