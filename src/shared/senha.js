import argon2 from 'argon2';

// Senhas com argon2id (padrão da lib). Nunca guardar a senha em texto puro.
export function hashSenha(senha) {
  return argon2.hash(senha);
}

export function verificarSenha(hash, senha) {
  return argon2.verify(hash, senha);
}
