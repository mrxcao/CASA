import mongoose from 'mongoose';
import { imagensField } from '../../shared/schemas/arquivo.js';

// Especialidade pertence a um tipo de prestador (ex.: Médico → Oncologista).
const especialidadeSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    tipo: { type: mongoose.Schema.Types.ObjectId, ref: 'TipoPrestador', required: true },
    descricao: { type: String, trim: true },
    imagens: imagensField(),
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'especialidades' },
);

// Mesmo nome pode existir em tipos diferentes, mas não duas vezes no mesmo tipo.
especialidadeSchema.index({ tipo: 1, nome: 1 }, { unique: true });

export const Especialidade = mongoose.model('Especialidade', especialidadeSchema);
