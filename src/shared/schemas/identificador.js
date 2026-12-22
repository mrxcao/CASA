import { z } from 'zod';

// ObjectId do Mongo em texto (24 caracteres hexadecimais).
export const idZod = z.string().regex(/^[a-f\d]{24}$/i, 'Identificador inválido');
