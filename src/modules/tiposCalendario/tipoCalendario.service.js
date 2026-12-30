import { AppError } from '../../shared/errors.js';
import { listarPaginado, listaSchema, regexSegura } from '../../utils/listagem.js';
import { TipoCalendario } from './tipoCalendario.model.js';

function naoEncontrado() {
  return new AppError(404, 'NOT_FOUND', 'Tipo de calendário não encontrado');
}

export async function listar(query) {
  const { page, limit, q, ativo } = listaSchema.parse(query);
  const filtro = { ativo };
  if (q) filtro.nome = regexSegura(q);
  return listarPaginado(TipoCalendario, filtro, { page, limit });
}

export async function buscar(id) {
  const tipo = await TipoCalendario.findById(id).lean();
  if (!tipo) throw naoEncontrado();
  return tipo;
}

export async function criar(dados) {
  const tipo = new TipoCalendario(dados);
  await tipo.save();
  return tipo.toObject();
}

export async function atualizar(id, dados) {
  const tipo = await TipoCalendario.findById(id);
  if (!tipo) throw naoEncontrado();
  tipo.set(dados);
  await tipo.save();
  return tipo.toObject();
}

// Exclusão lógica: lançamentos antigos continuam apontando para o tipo.
export async function desativar(id) {
  const tipo = await TipoCalendario.findByIdAndUpdate(id, { ativo: false });
  if (!tipo) throw naoEncontrado();
}
