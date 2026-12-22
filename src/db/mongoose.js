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

// Equivalente ao "select 1" do SQL: ida e volta ao servidor. Lança erro se não houver conexão.
export async function pingBanco() {
  const resposta = await mongoose.connection.db.admin().ping();
  return resposta.ok === 1;
}

export function estadoBanco() {
  // 1 = conectado (valor do Mongoose para readyState)
  return mongoose.connection.readyState === 1 ? 'conectado' : 'desconectado';
}
