import { AppError } from '../../shared/errors.js';
import { aplicarAlteracoes } from '../../utils/atualizacao.js';
import { listarPaginado, listaSchema, regexSegura } from '../../utils/listagem.js';
import { Loja } from './loja.model.js';

function naoEncontrada() {
  return new AppError(404, 'NOT_FOUND', 'Loja não encontrada');
}

export async function listar(query) {
  const { page, limit, q, ativo } = listaSchema.parse(query);
  const filtro = { ativo };
  if (q) filtro.nome = regexSegura(q);
  return listarPaginado(Loja, filtro, { page, limit });
}

export async function buscar(id) {
  const loja = await Loja.findById(id).lean();
  if (!loja) throw naoEncontrada();
  return loja;
}

export async function criar(dados) {
  const loja = aplicarAlteracoes(new Loja(), dados);
  await loja.save();
  return loja.toObject();
}

export async function atualizar(id, dados) {
  const loja = await Loja.findById(id);
  if (!loja) throw naoEncontrada();
  aplicarAlteracoes(loja, dados);
  await loja.save();
  return loja.toObject();
}

export async function desativar(id) {
  const loja = await Loja.findByIdAndUpdate(id, { ativo: false });
  if (!loja) throw naoEncontrada();
}
