import { criarTokenSchema, listarTokensSchema } from './token.schemas.js';
import { emitirToken, listarAtivos, revogar } from './token.service.js';

export async function criarToken(req, res) {
  const { nome, aplicacao } = criarTokenSchema.parse(req.body);

  // O token é mostrado só nesta resposta. Depois só dá para revogar.
  const token = await emitirToken({
    usuario: req.usuario.id,
    papel: req.usuario.papel,
    tipo: 'aplicacao',
    nome,
    aplicacao,
  });

  res.status(201).json({ token, nome, aplicacao });
}

export async function listarTokens(req, res) {
  const { page, limit } = listarTokensSchema.parse(req.query);
  res.json(await listarAtivos({ page, limit }));
}

export async function revogarToken(req, res) {
  await revogar(req.params.id);
  res.status(204).end();
}
