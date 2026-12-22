import mongoose from 'mongoose';
import { AppError } from './errors.js';

// Confere que todos os ids apontam para registros existentes e ativos.
export async function garantirReferencias(model, ids, campo) {
  const unicos = [...new Set(ids.map(String))];
  const encontrados = await model.countDocuments({
    _id: mongoose.trusted({ $in: unicos }),
    ativo: true,
  });

  if (encontrados !== unicos.length) {
    throw new AppError(400, 'REFERENCIA_INVALIDA', `Referência inválida em "${campo}"`);
  }
}
