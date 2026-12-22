import mongoose from 'mongoose';
import { AppError } from '../../shared/errors.js';
import { garantirReferencias } from '../../shared/referencias.js';
import { aplicarAlteracoes } from '../../utils/atualizacao.js';
import { Prestador } from '../prestadores/prestador.model.js';
import { Produto } from '../produtos/produto.model.js';
import { Loja } from '../lojas/loja.model.js';
import { Calendario } from './calendario.model.js';

function naoEncontrado() {
  return new AppError(404, 'NOT_FOUND', 'Registro do calendário não encontrado');
}

async function validarVinculos(dados) {
  if (dados.prestador) await garantirReferencias(Prestador, [dados.prestador], 'prestador');
  if (dados.produto) await garantirReferencias(Produto, [dados.produto], 'produto');
  if (dados.loja) await garantirReferencias(Loja, [dados.loja], 'loja');
}

export async function listar({ page, limit, de, ate, tipo }) {
  const filtro = {};
  if (tipo) filtro.tipo = tipo;
  if (de || ate) {
    // Intervalo com operadores: marcado como confiável para o sanitizeFilter.
    filtro.entrada = mongoose.trusted({
      ...(de && { $gte: de }),
      ...(ate && { $lte: ate }),
    });
  }

  const [data, total] = await Promise.all([
    Calendario.find(filtro)
      .sort({ entrada: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Calendario.countDocuments(filtro),
  ]);

  return { data, page, limit, total };
}

export async function buscar(id) {
  const registro = await Calendario.findById(id).lean();
  if (!registro) throw naoEncontrado();
  return registro;
}

export async function criar(dados) {
  await validarVinculos(dados);
  const registro = aplicarAlteracoes(new Calendario(), dados);
  await registro.save();
  return registro.toObject();
}

export async function atualizar(id, dados) {
  await validarVinculos(dados);
  const registro = await Calendario.findById(id);
  if (!registro) throw naoEncontrado();
  aplicarAlteracoes(registro, dados);
  await registro.save();
  return registro.toObject();
}

// Calendário tem DELETE físico (ver CLAUDE.md).
export async function remover(id) {
  const removido = await Calendario.findByIdAndDelete(id);
  if (!removido) throw naoEncontrado();
}
