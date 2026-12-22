import mongoose from 'mongoose';
import { imagensField } from '../../shared/schemas/arquivo.js';

const tipoPrestadorSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, unique: true, trim: true },
    atendeNaCasa: { type: Boolean, default: false },
    descricao: { type: String, trim: true },
    imagens: imagensField(),
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'tiposPrestador' },
);

export const TipoPrestador = mongoose.model('TipoPrestador', tipoPrestadorSchema);
