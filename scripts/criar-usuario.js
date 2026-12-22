// Cria um usuário. Não existe cadastro público: use este script.
// Uso: npm run user:create   (ou: node --env-file=.env scripts/criar-usuario.js)
import readline from 'node:readline';
import { stdin, stdout } from 'node:process';
import { conectarBanco, desconectarBanco } from '../src/db/mongoose.js';
import { Usuario } from '../src/modules/usuarios/usuario.model.js';
import { hashSenha } from '../src/shared/senha.js';

// Lê uma linha por vez, na ordem. Não perde linhas se a entrada chegar de uma vez.
const interface_ = readline.createInterface({ input: stdin });
const linhas = interface_[Symbol.asyncIterator]();

async function perguntar(texto) {
  stdout.write(texto);
  const { value, done } = await linhas.next();
  if (done) throw new Error('entrada encerrada antes de todos os dados');
  return value.trim();
}

try {
  const nome = await perguntar('Nome: ');
  const email = (await perguntar('E-mail: ')).toLowerCase();
  // A senha aparece na tela, por ser uso pessoal e script de uso eventual.
  const senha = await perguntar('Senha (mínimo 8 caracteres): ');
  const papelDigitado = (await perguntar('Papel [admin/membro] (padrão admin): ')).toLowerCase();
  const papel = papelDigitado || 'admin';

  if (!nome || !email.includes('@')) throw new Error('Nome e e-mail são obrigatórios');
  if (senha.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres');
  if (!['admin', 'membro'].includes(papel)) {
    throw new Error(`Papel inválido: "${papelDigitado}". Use admin ou membro`);
  }

  await conectarBanco();
  const usuario = await Usuario.create({ nome, email, papel, senhaHash: await hashSenha(senha) });
  console.log(`\nUsuário criado: ${usuario.email} (${usuario.papel})`);
} catch (err) {
  // E-mail duplicado chega como erro 11000 do Mongo.
  const motivo = err.code === 11000 ? 'já existe um usuário com este e-mail' : err.message;
  console.error(`\nFalha: ${motivo}`);
  process.exitCode = 1;
} finally {
  interface_.close();
  await desconectarBanco();
}
