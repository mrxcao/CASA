import { AppError } from '../../shared/errors.js';
import { verificarSenha } from '../../shared/senha.js';
import { emitirToken } from '../tokens/token.service.js';
import { Token } from '../tokens/token.model.js';
import { Usuario } from '../usuarios/usuario.model.js';

export async function autenticar(email, senha) {
  const usuario = await Usuario.findOne({ email }).select('+senhaHash');
  const senhaOk = usuario && (await verificarSenha(usuario.senhaHash, senha));

  // Mesma mensagem para e-mail inexistente, senha errada e usuário desativado.
  if (!senhaOk || !usuario.ativo) {
    throw new AppError(401, 'CREDENCIAIS_INVALIDAS', 'E-mail ou senha inválidos');
  }

  return emitirToken({
    usuario: usuario._id,
    papel: usuario.papel,
    tipo: 'sessao',
    nome: 'Sessão de login',
  });
}

export async function encerrarSessao(jti) {
  await Token.updateOne({ jti, revogadoEm: null }, { revogadoEm: new Date() });
}
