import mongoose from 'mongoose';
import { arquivoSchema, imagensField } from '../../shared/schemas/arquivo.js';

const produtoSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    categoria: { type: String, trim: true },
    marca: { type: String, trim: true },
    modelo: { type: String, trim: true },
    numeroSerie: { type: String, trim: true },
    fabricante: { type: mongoose.Schema.Types.ObjectId, ref: 'Empresa' },
    loja: { type: mongoose.Schema.Types.ObjectId, ref: 'Loja' },
    dataCompra: { type: Date },
    valorCentavos: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: 'Valor deve estar em centavos (inteiro)' },
    },
    garantiaAte: { type: Date },
    comodo: { type: String, trim: true },
    observacoes: { type: String, trim: true },
    imagens: imagensField(),
    notaFiscal: arquivoSchema,
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'produtos' },
);

produtoSchema.index({ garantiaAte: 1 });
produtoSchema.index({ loja: 1 });

export const Produto = mongoose.model('Produto', produtoSchema);
