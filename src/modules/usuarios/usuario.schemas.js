import { z } from 'zod';

// Por enquanto a única alteração permitida é ativar ou desativar o usuário.
export const atualizarUsuarioSchema = z.object({ ativo: z.boolean() }).strict();
