import mongoose from 'mongoose';
import { env } from '../config/env.js';

// Evita injeção de operadores ($ne, $gt...) vindos de filtros montados com dados da requisição.
mongoose.set('sanitizeFilter', true);

export async function conectarBanco() {
  await mongoose.connect(env.MONGODB_URI, { dbName: env.MONGODB_DB });
}

export async function desconectarBanco() {
  await mongoose.disconnect();
}

export function estadoBanco() {
  // 1 = conectado (valor do Mongoose para readyState)
  return mongoose.connection.readyState === 1 ? 'conectado' : 'desconectado';
}
