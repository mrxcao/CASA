import mongoose from 'mongoose';
import { arquivoSchema, imagensField } from '../../shared/schemas/arquivo.js';

// Um item do conteúdo. O campo exigido depende do tipo (ver CLAUDE.md, manuais).
const itemManualSchema = new mongoose.Schema({
  tipo: { type: String, enum: ['texto', 'pdf', 'imagem', 'video', 'link'], required: true },
  texto: { type: String, trim: true },
  url: { type: String, trim: true, match: /^https:\/\/\S+$/ },
  arquivo: arquivoSchema,
});

itemManualSchema.pre('validate', function () {
  if (this.tipo === 'texto' && !this.texto) {
    this.invalidate('texto', 'Item de texto precisa de texto');
  }
  if (this.tipo === 'link' && !this.url) {
    this.invalidate('url', 'Item de link precisa de uma URL https');
  }
  if (['pdf', 'imagem', 'video'].includes(this.tipo) && !this.arquivo?.chave) {
    this.invalidate('arquivo', 'Item de arquivo precisa do arquivo enviado');
  }
});

const manualSchema = new mongoose.Schema(
  {
    produto: { type: mongoose.Schema.Types.ObjectId, ref: 'Produto', required: true },
    titulo: { type: String, required: true, trim: true },
    conteudo: [itemManualSchema],
    imagens: imagensField(),
  },
  { timestamps: true, collection: 'manuais' },
);

manualSchema.index({ produto: 1 });

export const Manual = mongoose.model('Manual', manualSchema);
