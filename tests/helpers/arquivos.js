// Arquivos mínimos com a assinatura real de cada formato (o tipo é conferido pelo conteúdo).
const zeros = (n) => Buffer.alloc(n);

// PNG válido: assinatura + bloco IHDR (sem ele o file-type não reconhece o formato).
export const png = () =>
  Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.from([0, 0, 0, 13]),
    Buffer.from('IHDR'),
    Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]),
    Buffer.from([0x90, 0x77, 0x53, 0xde]),
    zeros(16),
  ]);

export const jpeg = () =>
  Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]),
    zeros(64),
  ]);

export const pdf = (tamanho = 0) => Buffer.concat([Buffer.from('%PDF-1.4\n'), zeros(tamanho)]);

export const mp4 = () =>
  Buffer.concat([Buffer.from([0x00, 0x00, 0x00, 0x18]), Buffer.from('ftypmp42'), zeros(16)]);

export const texto = () => Buffer.from('isto é só um texto, não é imagem');
