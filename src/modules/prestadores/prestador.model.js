import mongoose from 'mongoose';
import { imagensField } from '../../shared/schemas/arquivo.js';
import { contatoSchema } from '../../shared/schemas/contato.js';
import { enderecoSchema } from '../../shared/schemas/endereco.js';

const prestadorSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    tipos: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TipoPrestador' }],
      validate: {
        validator: (lista) => lista.length > 0,
        message: 'Informe ao menos um tipo de prestador',
      },
    },
    empresa: { type: mongoose.Schema.Types.ObjectId, ref: 'Empresa' },
    // Cada uma precisa pertencer a um dos tipos do prestador (conferido no service).
    especialidades: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Especialidade' }],
    registroProfissional: {
      conselho: { type: String, trim: true },
      numero: { type: String, trim: true },
      uf: { type: String, match: /^[A-Z]{2}$/, uppercase: true },
    },
    contato: contatoSchema,
    endereco: enderecoSchema,
    nota: { type: Number, min: 1, max: 5 },
    observacoes: { type: String, trim: true },
    imagens: imagensField(),
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'prestadores' },
);

prestadorSchema.index({ tipos: 1 });
prestadorSchema.index({ empresa: 1 });

export const Prestador = mongoose.model('Prestador', prestadorSchema);
