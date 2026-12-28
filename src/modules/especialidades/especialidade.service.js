import { AppError } from '../../shared/errors.js';
import { garantirReferencias } from '../../shared/referencias.js';
import { idZod } from '../../shared/schemas/identificador.js';
import { aplicarAlteracoes } from '../../utils/atualizacao.js';
import { listarPaginado, listaSchema, regexSegura } from '../../utils/listagem.js';
import { TipoPrestador } from '../tiposPrestador/tipoPrestador.model.js';
import { Especialidade } from './especialidade.model.js';

function naoEncontrada() {
  return new AppError(404, 'NOT_FOUND', 'Especialidade não encontrada');
}

// Além da paginação padrão, aceita ?tipo=<id> para listar só as especialidades de um tipo.
export async function listar(query) {
  const { tipo, ...resto } = query;
  const { page, limit, q, ativo } = listaSchema.parse(resto);
  const filtro = { ativo };
  if (q) filtro.nome = regexSegura(q);
  if (tipo !== undefined) filtro.tipo = idZod.parse(tipo);
  return listarPaginado(Especialidade, filtro, { page, limit });
}

export async function buscar(id) {
  const especialidade = await Especialidade.findById(id).lean();
  if (!especialidade) throw naoEncontrada();
  return especialidade;
}

export async function criar(dados) {
  await garantirReferencias(TipoPrestador, [dados.tipo], 'tipo');
  const especialidade = aplicarAlteracoes(new Especialidade(), dados);
  await especialidade.save();
  return especialidade.toObject();
}

export async function atualizar(id, dados) {
  const especialidade = await Especialidade.findById(id);
  if (!especialidade) throw naoEncontrada();
  aplicarAlteracoes(especialidade, dados);
  await especialidade.save();
  return especialidade.toObject();
}

// Exclusão lógica, como nos demais cadastros.
export async function desativar(id) {
  const especialidade = await Especialidade.findByIdAndUpdate(id, { ativo: false });
  if (!especialidade) throw naoEncontrada();
}
