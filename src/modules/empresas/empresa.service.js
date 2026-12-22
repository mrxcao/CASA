import { AppError } from '../../shared/errors.js';
import { aplicarAlteracoes } from '../../utils/atualizacao.js';
import { listarPaginado, listaSchema, regexSegura } from '../../utils/listagem.js';
import { Empresa } from './empresa.model.js';

function naoEncontrada() {
  return new AppError(404, 'NOT_FOUND', 'Empresa não encontrada');
}

export async function listar(query) {
  const { page, limit, q, ativo } = listaSchema.parse(query);
  const filtro = { ativo };
  if (q) filtro.nome = regexSegura(q);
  return listarPaginado(Empresa, filtro, { page, limit });
}

export async function buscar(id) {
  const empresa = await Empresa.findById(id).lean();
  if (!empresa) throw naoEncontrada();
  return empresa;
}

export async function criar(dados) {
  const empresa = aplicarAlteracoes(new Empresa(), dados);
  await empresa.save();
  return empresa.toObject();
}

export async function atualizar(id, dados) {
  const empresa = await Empresa.findById(id);
  if (!empresa) throw naoEncontrada();
  aplicarAlteracoes(empresa, dados);
  await empresa.save();
  return empresa.toObject();
}

export async function desativar(id) {
  const empresa = await Empresa.findByIdAndUpdate(id, { ativo: false });
  if (!empresa) throw naoEncontrada();
}
