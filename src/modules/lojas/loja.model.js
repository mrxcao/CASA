import mongoose from 'mongoose';
import { imagensField } from '../../shared/schemas/arquivo.js';
import { contatoSchema } from '../../shared/schemas/contato.js';
import { enderecoSchema } from '../../shared/schemas/endereco.js';

const lojaSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    online: { type: Boolean, default: false },
    cnpj: { type: String, match: /^\d{14}$/ },
    contato: contatoSchema,
    endereco: enderecoSchema,
    observacoes: { type: String, trim: true },
    imagens: imagensField(),
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'lojas' },
);

// CNPJ único só quando preenchido (ver CLAUDE.md, nota sobre CNPJ).
lojaSchema.index(
  { cnpj: 1 },
  { unique: true, partialFilterExpression: { cnpj: { $type: 'string' } } },
);

// Loja física precisa de endereço. Loja online pode ficar sem.
lojaSchema.pre('validate', function () {
  if (!this.online && !this.endereco?.cidade) {
    this.invalidate('endereco', 'Endereço é obrigatório para loja física');
  }
});

export const Loja = mongoose.model('Loja', lojaSchema);
