import { AppError } from '../../shared/errors.js';
import { Usuario } from './usuario.model.js';

export async function definirAtivo({ idAlvo, idSolicitante, ativo }) {
  if (idAlvo === idSolicitante && !ativo) {
    throw new AppError(400, 'OPERACAO_INVALIDA', 'Você não pode desativar a própria conta');
  }

  const usuario = await Usuario.findByIdAndUpdate(idAlvo, { ativo }, { new: true }).lean();
  if (!usuario) throw new AppError(404, 'NOT_FOUND', 'Usuário não encontrado');

  return {
    id: String(usuario._id),
    nome: usuario.nome,
    email: usuario.email,
    papel: usuario.papel,
    ativo: usuario.ativo,
  };
}
