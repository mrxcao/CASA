import { Router } from 'express';
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';
import { authMiddleware } from '../../middlewares/auth.js';
import { login, logout } from './auth.controller.js';

const router = Router();

// 5 tentativas erradas a cada 15 min, por IP + e-mail. Acertos não contam.
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => {
    const email = String(req.body?.email ?? '').toLowerCase();
    return `${ipKeyGenerator(req.ip)}|${email}`;
  },
  handler: (req, res) => {
    res.status(429).json({
      error: { code: 'MUITAS_TENTATIVAS', message: 'Muitas tentativas. Aguarde 15 minutos.' },
    });
  },
});

router.post('/login', limiteLogin, login);
router.post('/logout', authMiddleware, logout);

export default router;
