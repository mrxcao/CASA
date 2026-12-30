import mongoose from 'mongoose';
import { AppError } from '../../shared/errors.js';
import { garantirReferencias } from '../../shared/referencias.js';
import { aplicarAlteracoes } from '../../utils/atualizacao.js';
import { Prestador } from '../prestadores/prestador.model.js';
import { Produto } from '../produtos/produto.model.js';
import { Loja } from '../lojas/loja.model.js';
import { TipoCalendario } from '../tiposCalendario/tipoCalendario.model.js';
import { Calendario } from './calendario.model.js';

function naoEncontrado() {
  return new AppError(404, 'NOT_FOUND', 'Registro do calendário não encontrado');
}

// Confere o tipo e o vínculo que ele exige. `atual` é o registro antes da alteração (ou null na criação).
async function validarTipoEVinculos(dados, atual) {
  if (dados.tipo) {
    const tipo = await TipoCalendario.findById(dados.tipo).lean();
    if (!tipo || !tipo.ativo) {
      throw new AppError(
        400,
        'REFERENCIA_INVALIDA',
        'Tipo de calendário não existe ou está desativado',
      );
    }
  }

  const tipoId = dados.tipo ?? atual?.tipo;
  const tipo = await TipoCalendario.findById(tipoId).lean();
  // Valor final de cada referência: o que veio na requisição ou o que já estava salvo.
  const final = { ...atual, ...dados };
  const faltando = [];
  if (tipo.vinculo === 'prestador' && !final.prestador) {
    faltando.push({ campo: 'prestador', mensagem: `Tipo "${tipo.nome}" precisa de um prestador` });
  }
  if (tipo.vinculo === 'produto' && !final.produto) {
    faltando.push({ campo: 'produto', mensagem: `Tipo "${tipo.nome}" precisa de um produto` });
  }
  if (faltando.length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Dados inválidos', faltando);
  }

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
  await validarTipoEVinculos(dados, null);
  const registro = aplicarAlteracoes(new Calendario(), dados);
  await registro.save();
  return registro.toObject();
}

export async function atualizar(id, dados) {
  const registro = await Calendario.findById(id);
  if (!registro) throw naoEncontrado();
  await validarTipoEVinculos(dados, registro.toObject());
  aplicarAlteracoes(registro, dados);
  await registro.save();
  return registro.toObject();
}

// Calendário tem DELETE físico (ver CLAUDE.md).
export async function remover(id) {
  const removido = await Calendario.findByIdAndDelete(id);
  if (!removido) throw naoEncontrado();
}
