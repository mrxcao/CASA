import mongoose from 'mongoose';
import { imagensField } from '../../shared/schemas/arquivo.js';

// Tipo de lançamento do calendário. O vínculo diz qual referência o lançamento exige:
// 'prestador' (visita), 'produto' (compra) ou 'nenhum' (só data e descrição).
const tipoCalendarioSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, unique: true, trim: true },
    vinculo: { type: String, enum: ['prestador', 'produto', 'nenhum'], default: 'nenhum' },
    descricao: { type: String, trim: true },
    imagens: imagensField(),
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'tiposCalendario' },
);

export const TipoCalendario = mongoose.model('TipoCalendario', tipoCalendarioSchema);
