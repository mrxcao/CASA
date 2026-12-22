import { Router } from 'express';
import { atualizarUsuario } from './usuario.controller.js';

const router = Router();

// Montado em /api/v1/usuarios com autenticação e papel admin (ver app.js).
router.patch('/:id', atualizarUsuario);

export default router;
