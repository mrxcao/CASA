// Cria um usuário. Não existe cadastro público: use este script.
// Uso: npm run user:create   (ou: node --env-file=.env scripts/criar-usuario.js)
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { conectarBanco, desconectarBanco } from '../src/db/mongoose.js';
import { Usuario } from '../src/modules/usuarios/usuario.model.js';
import { hashSenha } from '../src/shared/senha.js';

const rl = readline.createInterface({ input: stdin, output: stdout });

try {
  const nome = (await rl.question('Nome: ')).trim();
  const email = (await rl.question('E-mail: ')).trim().toLowerCase();
  // A senha aparece na tela, por ser uso pessoal e script de uso eventual.
  const senha = await rl.question('Senha (mínimo 8 caracteres): ');
  const papel = (await rl.question('Papel [admin/membro] (padrão admin): ')).trim() || 'admin';
  rl.close();

  if (!nome || !email.includes('@')) throw new Error('Nome e e-mail são obrigatórios');
  if (senha.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres');
  if (!['admin', 'membro'].includes(papel)) throw new Error('Papel inválido');

  await conectarBanco();
  const usuario = await Usuario.create({ nome, email, papel, senhaHash: await hashSenha(senha) });
  console.log(`Usuário criado: ${usuario.email} (${usuario.papel})`);
} catch (err) {
  // E-mail duplicado chega como erro 11000 do Mongo.
  const motivo = err.code === 11000 ? 'já existe um usuário com este e-mail' : err.message;
  console.error(`Falha: ${motivo}`);
  process.exitCode = 1;
} finally {
  rl.close();
  await desconectarBanco();
}
