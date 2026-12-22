import { env } from '../../config/env.js';
import { criarStorageLocal } from './local.js';

export const storage = criarStorageLocal(env.UPLOAD_DIR);
