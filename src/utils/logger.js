import pino from 'pino';
import { env } from '../config/env.js';

// Nunca logar token, senha ou corpo de upload. Os caminhos abaixo são redigidos se aparecerem.
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'senha',
      'senhaHash',
      'token',
      '*.senha',
      '*.token',
    ],
    censor: '[REDIGIDO]',
  },
});
