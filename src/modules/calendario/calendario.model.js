import mongoose from 'mongoose';

const calendarioSchema = new mongoose.Schema(
  {
    tipo: { type: String, enum: ['visita', 'compra'], required: true },
    entrada: { type: Date, required: true },
    saida: { type: Date },
    prestador: { type: mongoose.Schema.Types.ObjectId, ref: 'Prestador' },
    produto: { type: mongoose.Schema.Types.ObjectId, ref: 'Produto' },
    loja: { type: mongoose.Schema.Types.ObjectId, ref: 'Loja' },
    titulo: { type: String, trim: true },
    descricao: { type: String, trim: true },
    valorCentavos: {
      type: Number,
      min: 0,
      validate: { validator: Number.isInteger, message: 'Valor deve estar em centavos (inteiro)' },
    },
    status: { type: String, enum: ['agendado', 'realizado', 'cancelado'], default: 'agendado' },
  },
  { timestamps: true, collection: 'calendario' },
);

calendarioSchema.index({ entrada: -1 });
calendarioSchema.index({ prestador: 1, entrada: -1 });
calendarioSchema.index({ produto: 1 });

// Regras que dependem de mais de um campo.
calendarioSchema.pre('validate', function () {
  if (this.tipo === 'visita' && !this.prestador) {
    this.invalidate('prestador', 'Visita precisa de um prestador');
  }
  if (this.tipo === 'compra' && !this.produto) {
    this.invalidate('produto', 'Compra precisa de um produto');
  }
  if (this.saida && this.entrada && this.saida < this.entrada) {
    this.invalidate('saida', 'Saída não pode ser anterior à entrada');
  }
});

export const Calendario = mongoose.model('Calendario', calendarioSchema);
