import { AppError } from '../../shared/errors.js';
import { garantirReferencias } from '../../shared/referencias.js';
import { Empresa } from '../empresas/empresa.model.js';
import { TipoPrestador } from '../tiposPrestador/tipoPrestador.model.js';
import { aplicarAlteracoes } from '../../utils/atualizacao.js';
import { listarPaginado, listaSchema, regexSegura } from '../../utils/listagem.js';
import { Prestador } from './prestador.model.js';

function naoEncontrado() {
  return new AppError(404, 'NOT_FOUND', 'Prestador não encontrado');
}

async function validarVinculos(dados) {
  if (dados.tipos) await garantirReferencias(TipoPrestador, dados.tipos, 'tipos');
  if (dados.empresa) await garantirReferencias(Empresa, [dados.empresa], 'empresa');
}

export async function listar(query) {
  const { page, limit, q, ativo } = listaSchema.parse(query);
  const filtro = { ativo };
  if (q) filtro.nome = regexSegura(q);
  return listarPaginado(Prestador, filtro, { page, limit });
}

export async function buscar(id) {
  const prestador = await Prestador.findById(id).lean();
  if (!prestador) throw naoEncontrado();
  return prestador;
}

export async function criar(dados) {
  await validarVinculos(dados);
  const prestador = aplicarAlteracoes(new Prestador(), dados);
  await prestador.save();
  return prestador.toObject();
}

export async function atualizar(id, dados) {
  await validarVinculos(dados);
  const prestador = await Prestador.findById(id);
  if (!prestador) throw naoEncontrado();
  aplicarAlteracoes(prestador, dados);
  await prestador.save();
  return prestador.toObject();
}

export async function desativar(id) {
  const prestador = await Prestador.findByIdAndUpdate(id, { ativo: false });
  if (!prestador) throw naoEncontrado();
}
