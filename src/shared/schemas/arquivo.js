import mongoose from 'mongoose';

// Metadados de um arquivo. O binário fica no storage, não no documento.
export const arquivoSchema = new mongoose.Schema(
  {
    chave: { type: String, required: true },
    nomeOriginal: { type: String, required: true },
    mime: { type: String, required: true },
    tamanho: { type: Number, required: true, min: 0 },
    enviadoEm: { type: Date, default: Date.now },
  },
  { _id: false },
);

export const LIMITE_IMAGENS = 10;

// Lista de imagens com o limite de 10 garantido pelo banco.
export function imagensField() {
  return {
    type: [arquivoSchema],
    default: [],
    validate: {
      validator: (lista) => lista.length <= LIMITE_IMAGENS,
      message: `No máximo ${LIMITE_IMAGENS} imagens por registro`,
    },
  };
}
