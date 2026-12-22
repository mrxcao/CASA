import { app } from './app.js';
import { env } from './config/env.js';
import { conectarBanco, desconectarBanco } from './db/mongoose.js';
import { logger } from './utils/logger.js';

async function iniciar() {
  await conectarBanco();
  logger.info({ banco: env.MONGODB_DB }, 'banco conectado');

  const servidor = app.listen(env.PORT, env.HOST, () => {
    logger.info({ host: env.HOST, porta: env.PORT }, 'API no ar');
  });

  const desligar = (sinal) => {
    logger.info({ sinal }, 'desligando');
    servidor.close(async () => {
      await desconectarBanco();
      process.exit(0);
    });
  };
  process.on('SIGINT', desligar);
  process.on('SIGTERM', desligar);
}

iniciar().catch((err) => {
  // Loga só a mensagem: detalhes de conexão podem trazer host e usuário.
  logger.fatal({ motivo: err.message }, 'falha ao iniciar');
  process.exit(1);
});
