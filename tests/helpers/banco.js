import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

// Banco em memória: nenhum teste toca o banco real.
let servidor;

export async function iniciarBancoTeste() {
  servidor = await MongoMemoryServer.create();
  await mongoose.connect(servidor.getUri(), { dbName: 'CASA_TESTE' });
}

export async function pararBanco() {
  await mongoose.disconnect();
  await servidor?.stop();
}
