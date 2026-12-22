import { loginSchema } from './auth.schemas.js';
import { autenticar, encerrarSessao } from './auth.service.js';

export async function login(req, res) {
  const { email, senha } = loginSchema.parse(req.body);
  const token = await autenticar(email, senha);
  res.json({ token });
}

export async function logout(req, res) {
  await encerrarSessao(req.token.jti);
  res.status(204).end();
}
