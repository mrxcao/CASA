import { AppError } from '../../shared/errors.js';
import { listarPaginado, listaSchema, regexSegura } from '../../utils/listagem.js';
import { TipoPrestador } from './tipoPrestador.model.js';

function naoEncontrado() {
  return new AppError(404, 'NOT_FOUND', 'Tipo de prestador não encontrado');
}

export async function listar(query) {
  const { page, limit, q, ativo } = listaSchema.parse(query);
  const filtro = { ativo };
  if (q) filtro.nome = regexSegura(q);
  return listarPaginado(TipoPrestador, filtro, { page, limit });
}

export async function buscar(id) {
  const tipo = await TipoPrestador.findById(id).lean();
  if (!tipo) throw naoEncontrado();
  return tipo;
}

export async function criar(dados) {
  const tipo = new TipoPrestador(dados);
  await tipo.save();
  return tipo.toObject();
}

export async function atualizar(id, dados) {
  const tipo = await TipoPrestador.findById(id);
  if (!tipo) throw naoEncontrado();
  tipo.set(dados);
  await tipo.save();
  return tipo.toObject();
}

// Exclusão lógica: o registro continua no banco com ativo false.
export async function desativar(id) {
  const tipo = await TipoPrestador.findByIdAndUpdate(id, { ativo: false });
  if (!tipo) throw naoEncontrado();
}
