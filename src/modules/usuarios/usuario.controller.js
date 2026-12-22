import { atualizarUsuarioSchema } from './usuario.schemas.js';
import { definirAtivo } from './usuario.service.js';

export async function atualizarUsuario(req, res) {
  const { ativo } = atualizarUsuarioSchema.parse(req.body);
  const usuario = await definirAtivo({
    idAlvo: req.params.id,
    idSolicitante: req.usuario.id,
    ativo,
  });
  res.json(usuario);
}
