import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Banco em memória: nenhum teste toca o banco real.
let servidor;

export async function iniciarBancoTeste() {
  servidor = await MongoMemoryServer.create();
  await mongoose.connect(servidor.getUri(), { dbName: 'CASA_TESTE' });
  // Garante que os índices (inclusive os únicos parciais) existam antes dos testes.
  await Promise.all(mongoose.modelNames().map((nome) => mongoose.model(nome).init()));
}

export async function pararBanco() {
  await mongoose.disconnect();
  await servidor?.stop();
}
