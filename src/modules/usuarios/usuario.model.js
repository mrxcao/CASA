import mongoose from 'mongoose';

const usuarioSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    senhaHash: { type: String, required: true, select: false },
    papel: { type: String, enum: ['admin', 'membro'], default: 'membro' },
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'usuarios' },
);

export const Usuario = mongoose.model('Usuario', usuarioSchema);
