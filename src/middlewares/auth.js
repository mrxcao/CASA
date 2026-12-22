import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../shared/errors.js';
import { Token } from '../modules/tokens/token.model.js';
import { Usuario } from '../modules/usuarios/usuario.model.js';
import { logger } from '../utils/logger.js';

const INTERVALO_USO_MS = 60 * 1000;

// Valida assinatura, registro do jti (não revogado) e usuário ativo.
export async function authMiddleware(req, _res, next) {
  const [esquema, valor] = (req.headers.authorization ?? '').split(' ');
  if (esquema !== 'Bearer' || !valor) {
    throw new AppError(401, 'NAO_AUTENTICADO', 'Token ausente');
  }

  let payload;
  try {
    payload = jwt.verify(valor, env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'TOKEN_INVALIDO', 'Token inválido');
  }
  if (typeof payload.jti !== 'string') {
    throw new AppError(401, 'TOKEN_INVALIDO', 'Token inválido');
  }

  const registro = await Token.findOne({ jti: payload.jti }).lean();
  if (!registro) throw new AppError(401, 'TOKEN_INVALIDO', 'Token inválido');
  if (registro.revogadoEm) throw new AppError(401, 'TOKEN_REVOGADO', 'Token revogado');

  const usuario = await Usuario.findById(registro.usuario).lean();
  if (!usuario || !usuario.ativo) throw new AppError(401, 'TOKEN_INVALIDO', 'Token inválido');

  req.usuario = { id: String(usuario._id), papel: usuario.papel };
  req.token = { jti: registro.jti, tipo: registro.tipo };

  // Atualiza ultimoUsoEm no máximo 1 vez por minuto, sem atrasar a resposta.
  const limite = new Date(Date.now() - INTERVALO_USO_MS);
  Token.updateOne(
    {
      jti: registro.jti,
      $or: [{ ultimoUsoEm: null }, { ultimoUsoEm: mongoose.trusted({ $lt: limite }) }],
    },
    { ultimoUsoEm: new Date() },
  ).catch((err) => logger.warn({ motivo: err.message }, 'falha ao atualizar uso do token'));

  next();
}

export function exigirPapel(papel) {
  return (req, _res, next) => {
    if (req.usuario?.papel !== papel) {
      return next(new AppError(403, 'PERMISSAO_NEGADA', 'Acesso negado'));
    }
    next();
  };
}
