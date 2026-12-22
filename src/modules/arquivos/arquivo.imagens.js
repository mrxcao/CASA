import { uploadArquivo } from '../../middlewares/upload.js';
import { anexarImagem, removerImagem } from './arquivo.service.js';

// Registra POST e DELETE de imagens em qualquer recurso que tenha o campo `imagens`.
export function registrarRotasImagens(router, Model) {
  router.post('/:id/imagens', uploadArquivo, async (req, res) => {
    const meta = await anexarImagem(Model, req.params.id, req.file);
    res.status(201).json(meta);
  });

  router.delete('/:id/imagens/:chave', async (req, res) => {
    await removerImagem(Model, req.params.id, req.params.chave);
    res.status(204).end();
  });
}
