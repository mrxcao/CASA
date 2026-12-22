import mongoose from 'mongoose';
import { imagensField } from '../../shared/schemas/arquivo.js';
import { contatoSchema } from '../../shared/schemas/contato.js';
import { enderecoSchema } from '../../shared/schemas/endereco.js';

const PAPEIS = ['prestadora', 'fabricante', 'assistencia'];

const empresaSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    razaoSocial: { type: String, trim: true },
    cnpj: { type: String, match: /^\d{14}$/ },
    papeis: [{ type: String, enum: PAPEIS }],
    contato: contatoSchema,
    endereco: enderecoSchema,
    observacoes: { type: String, trim: true },
    imagens: imagensField(),
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'empresas' },
);

// CNPJ único só quando preenchido. Por isso não usa sparse: sparse trataria null como valor.
empresaSchema.index(
  { cnpj: 1 },
  { unique: true, partialFilterExpression: { cnpj: { $type: 'string' } } },
);

export const Empresa = mongoose.model('Empresa', empresaSchema);
export { PAPEIS };
