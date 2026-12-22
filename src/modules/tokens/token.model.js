import mongoose from 'mongoose';

const tokenSchema = new mongoose.Schema(
  {
    jti: { type: String, required: true, unique: true, index: true },
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true, index: true },
    tipo: { type: String, enum: ['sessao', 'aplicacao'], required: true },
    nome: { type: String, required: true, trim: true },
    aplicacao: { type: String, trim: true },
    revogadoEm: { type: Date, default: null },
    ultimoUsoEm: { type: Date, default: null },
  },
  { timestamps: true, collection: 'tokens' },
);

export const Token = mongoose.model('Token', tokenSchema);
