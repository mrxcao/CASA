import mongoose from 'mongoose';

const tipoPrestadorSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, unique: true, trim: true },
    atendeNaCasa: { type: Boolean, default: false },
    descricao: { type: String, trim: true },
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'tiposPrestador' },
);

export const TipoPrestador = mongoose.model('TipoPrestador', tipoPrestadorSchema);
