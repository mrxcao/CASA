import mongoose from 'mongoose';
import { AppError } from '../../shared/errors.js';
import { hashSenha } from '../../shared/senha.js';
import { listarPaginado, listaSchema, regexSegura } from '../../utils/listagem.js';
import { Token } from '../tokens/token.model.js';
import { Usuario } from './usuario.model.js';

function naoEncontrado() {
  return new AppError(404, 'NOT_FOUND', 'Usuário não encontrado');
}

// A senha nunca sai da API: o schema marca senhaHash com select false, e aqui removemos por garantia.
function paraResposta(usuario) {
  const resposta = { ...usuario };
  delete resposta.senhaHash;
  return resposta;
}

export async function listar(query) {
  const { page, limit, q, ativo } = listaSchema.parse(query);
  const filtro = { ativo };
  if (q) filtro.nome = regexSegura(q);
  return listarPaginado(Usuario, filtro, { page, limit });
}

export async function buscar(id) {
  const usuario = await Usuario.findById(id).lean();
  if (!usuario) throw naoEncontrado();
  return paraResposta(usuario);
}

export async function criar(dados) {
  const usuario = new Usuario({
    nome: dados.nome,
    email: dados.email,
    papel: dados.papel ?? 'membro',
    senhaHash: await hashSenha(dados.senha),
  });
  await usuario.save();
  return paraResposta(usuario.toObject());
}

// `solicitante` é quem fez a chamada (req.usuario) e `jtiAtual` é o token usado nela.
export async function atualizar(id, dados, { solicitante, jtiAtual }) {
  const ehProprio = id === solicitante.id;

  // Um admin não tira o próprio acesso: não desativa nem rebaixa a própria conta.
  if (ehProprio && (dados.ativo === false || (dados.papel && dados.papel !== 'admin'))) {
    throw new AppError(
      400,
      'OPERACAO_INVALIDA',
      'Você não pode desativar nem rebaixar a própria conta',
    );
  }

  const usuario = await Usuario.findById(id);
  if (!usuario) throw naoEncontrado();

  const { senha, ...campos } = dados;
  usuario.set(campos);
  if (senha) usuario.senhaHash = await hashSenha(senha);
  await usuario.save();

  // Trocar a senha encerra as outras sessões e tokens desse usuário. O token usado agora continua valendo.
  if (senha) {
    await Token.updateMany(
      { usuario: usuario._id, revogadoEm: null, jti: mongoose.trusted({ $ne: jtiAtual }) },
      { revogadoEm: new Date() },
    );
  }

  return paraResposta(usuario.toObject());
}
