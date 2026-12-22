import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors.js';
import { Token } from './token.model.js';

// Cria o registro em `tokens` e assina o JWT. Sem `exp`: a revogação é feita pelo registro.
export async function emitirToken({ usuario, papel, tipo, nome, aplicacao }) {
  const jti = randomUUID();
  await Token.create({ jti, usuario, tipo, nome, aplicacao });

  return jwt.sign({ sub: String(usuario), jti, papel }, env.JWT_SECRET, {
    algorithm: 'HS256',
    noTimestamp: true,
  });
}

export async function listarAtivos({ page, limit }) {
  const filtro = { revogadoEm: null };

  const [data, total] = await Promise.all([
    Token.find(filtro)
      .select('-jti')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Token.countDocuments(filtro),
  ]);

  return { data, page, limit, total };
}

export async function revogar(id) {
  const token = await Token.findById(id);
  if (!token) throw new AppError(404, 'NOT_FOUND', 'Token não encontrado');

  if (!token.revogadoEm) {
    token.revogadoEm = new Date();
    await token.save();
  }
}
