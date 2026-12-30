import fs from 'node:fs';

const ERRO = { $ref: '#/components/responses/Erro' };
const SEG = [{ bearerAuth: [] }];
const ID = { name: 'id', in: 'path', required: true, schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' } };
const CHAVE = { name: 'chave', in: 'path', required: true, schema: { type: 'string' } };
const ITEM = { name: 'itemId', in: 'path', required: true, schema: { type: 'string' } };
const ref = (n) => ({ $ref: `#/components/schemas/${n}` });
const json = (schema) => ({ 'application/json': { schema } });
const multipart = (props, req) => ({ 'multipart/form-data': { schema: { type: 'object', properties: props, required: req } } });
const arquivoBin = { type: 'string', format: 'binary' };
const resp = (desc, schema) => (schema ? { description: desc, content: json(schema) } : { description: desc });
const removido = { description: 'Removido' };
const paginado = (item) => ({
  type: 'object',
  properties: {
    data: { type: 'array', items: ref(item) },
    page: { type: 'integer' },
    limit: { type: 'integer' },
    total: { type: 'integer' },
  },
});
const qLista = [
  { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
];
const qAtivo = [
  { name: 'q', in: 'query', description: 'Busca pelo nome', schema: { type: 'string' } },
  { name: 'ativo', in: 'query', schema: { type: 'boolean', default: true } },
];
const UPLOAD_IMG = multipart({ arquivo: arquivoBin }, ['arquivo']);
const STATUS_ENUM = ['agendado', 'realizado', 'cancelado'];
const PAPEIS = ['prestadora', 'fabricante', 'assistencia'];

const paths = {};
const add = (caminho, metodo, op) => {
  paths[caminho] ??= {};
  paths[caminho][metodo] = op;
};

// ---------- Públicas ----------
add('/health', 'get', {
  tags: ['Sistema'], summary: 'Estado da API e do banco', security: [],
  responses: { 200: resp('OK', ref('Health')) },
});
add('/health/banco', 'get', {
  tags: ['Sistema'], summary: 'Ping no banco (equivalente ao "select 1 as OK")', security: [],
  responses: {
    200: resp('Banco respondeu', ref('BancoOK')),
    503: resp('Banco indisponível', ref('BancoErro')),
  },
});

// ---------- Auth ----------
add('/api/v1/auth/login', 'post', {
  tags: ['Auth'], summary: 'Login: devolve JWT sem expiração (revogável)', security: [],
  requestBody: { required: true, content: json(ref('Login')) },
  responses: {
    200: resp('Token', { type: 'object', properties: { token: { type: 'string' } } }),
    400: ERRO, 401: ERRO, 429: ERRO,
  },
});
add('/api/v1/auth/logout', 'post', {
  tags: ['Auth'], summary: 'Revoga o token usado na requisição', security: SEG,
  responses: { 204: { description: 'Revogado' }, 401: ERRO },
});

// ---------- Admin ----------
add('/api/v1/tokens', 'post', {
  tags: ['Admin'], summary: 'Cria token de aplicação. O token aparece só nesta resposta', security: SEG,
  requestBody: { required: true, content: json(ref('CriarToken')) },
  responses: { 201: resp('Criado', ref('TokenCriado')), 400: ERRO, 401: ERRO, 403: ERRO },
});
add('/api/v1/tokens', 'get', {
  tags: ['Admin'], summary: 'Lista tokens ativos, sem o token em si', security: SEG,
  parameters: qLista,
  responses: { 200: resp('Lista', paginado('Token')), 401: ERRO, 403: ERRO },
});
add('/api/v1/tokens/{id}', 'delete', {
  tags: ['Admin'], summary: 'Revoga um token', security: SEG, parameters: [ID],
  responses: { 204: { description: 'Revogado' }, 400: ERRO, 401: ERRO, 403: ERRO, 404: ERRO },
});
const USUARIO_SEG = { tags: ['Admin'], security: SEG };
add('/api/v1/usuarios', 'get', {
  ...USUARIO_SEG, summary: 'Lista usuários (sem senha)', parameters: [...qLista, ...qAtivo],
  responses: { 200: resp('Lista', paginado('UsuarioResumo')), 401: ERRO, 403: ERRO },
});
add('/api/v1/usuarios', 'post', {
  ...USUARIO_SEG, summary: 'Cria usuário (só admin; não existe cadastro público)',
  requestBody: { required: true, content: json(ref('CriarUsuario')) },
  responses: { 201: resp('Criado', ref('UsuarioResumo')), 400: ERRO, 401: ERRO, 403: ERRO, 409: ERRO },
});
add('/api/v1/usuarios/{id}', 'get', {
  ...USUARIO_SEG, summary: 'Busca um usuário', parameters: [ID],
  responses: { 200: resp('Usuário', ref('UsuarioResumo')), 400: ERRO, 401: ERRO, 403: ERRO, 404: ERRO },
});
add('/api/v1/usuarios/{id}', 'patch', {
  ...USUARIO_SEG, summary: 'Altera usuário. Desativado perde o acesso na hora; trocar senha encerra os outros tokens dele', parameters: [ID],
  requestBody: { required: true, content: json(ref('AtualizarUsuario')) },
  responses: { 200: resp('Atualizado', ref('UsuarioResumo')), 400: ERRO, 401: ERRO, 403: ERRO, 404: ERRO },
});
// ---------- CRUDs ----------
function crud(o) {
  const tag = [o.tag];
  const { base, schema, criar, atualizar, titulo } = o;
  const listaQ = o.listaQ ?? qAtivo;
  add(base, 'get', {
    tags: tag, summary: `Lista ${titulo}`, security: SEG, parameters: [...qLista, ...listaQ],
    responses: { 200: resp('Lista', paginado(schema)), 401: ERRO },
  });
  add(base, 'post', {
    tags: tag, summary: `Cria ${titulo}`, security: SEG,
    requestBody: { required: true, content: json(ref(criar)) },
    responses: { 201: resp('Criado', ref(schema)), 400: ERRO, 401: ERRO, 409: ERRO },
  });
  add(`${base}/{id}`, 'get', {
    tags: tag, summary: `Busca ${titulo} por id`, security: SEG, parameters: [ID],
    responses: { 200: resp('Encontrado', ref(schema)), 400: ERRO, 401: ERRO, 404: ERRO },
  });
  add(`${base}/{id}`, 'patch', {
    tags: tag, summary: `Atualiza ${titulo} (parcial)`, security: SEG, parameters: [ID],
    requestBody: { required: true, content: json(ref(atualizar)) },
    responses: { 200: resp('Atualizado', ref(schema)), 400: ERRO, 401: ERRO, 404: ERRO, 409: ERRO },
  });
  add(`${base}/{id}`, 'delete', {
    tags: tag,
    summary: o.fisico ? `Remove ${titulo} (exclusão física)` : `Desativa ${titulo} (exclusão lógica)`,
    security: SEG, parameters: [ID],
    responses: { 204: removido, 400: ERRO, 401: ERRO, 404: ERRO },
  });
  if (o.imagens !== false) {
    add(`${base}/{id}/imagens`, 'post', {
      tags: tag, summary: 'Envia imagem (jpeg, png, webp, heic). Máximo 10 por registro', security: SEG,
      parameters: [ID], requestBody: { required: true, content: UPLOAD_IMG },
      responses: { 201: resp('Arquivo gravado', ref('Arquivo')), 400: ERRO, 401: ERRO, 404: ERRO, 413: ERRO, 415: ERRO },
    });
    add(`${base}/{id}/imagens/{chave}`, 'delete', {
      tags: tag, summary: 'Remove imagem e o arquivo do disco', security: SEG, parameters: [ID, CHAVE],
      responses: { 204: removido, 401: ERRO, 404: ERRO },
    });
  }
  for (const [c, m, op] of o.extras ?? []) add(c, m, op);
}

crud({ tag: 'Tipos de prestador', base: '/api/v1/tipos-prestador', titulo: 'tipo de prestador', schema: 'TipoPrestador', criar: 'CriarTipoPrestador', atualizar: 'AtualizarTipoPrestador' });
crud({ tag: 'Tipos de calendário', base: '/api/v1/tipos-calendario', titulo: 'tipo de calendário', schema: 'TipoCalendario', criar: 'CriarTipoCalendario', atualizar: 'AtualizarTipoCalendario' });
crud({
  tag: 'Especialidades', base: '/api/v1/especialidades', titulo: 'especialidade', schema: 'Especialidade',
  criar: 'CriarEspecialidade', atualizar: 'AtualizarEspecialidade',
  listaQ: [
    ...qAtivo,
    { name: 'tipo', in: 'query', description: 'Só as especialidades deste tipo de prestador', schema: { type: 'string' } },
  ],
});
crud({ tag: 'Empresas', base: '/api/v1/empresas', titulo: 'empresa', schema: 'Empresa', criar: 'CriarEmpresa', atualizar: 'AtualizarEmpresa' });
crud({ tag: 'Lojas', base: '/api/v1/lojas', titulo: 'loja', schema: 'Loja', criar: 'CriarLoja', atualizar: 'AtualizarLoja' });
crud({ tag: 'Prestadores', base: '/api/v1/prestadores', titulo: 'prestador', schema: 'Prestador', criar: 'CriarPrestador', atualizar: 'AtualizarPrestador' });
crud({
  tag: 'Produtos', base: '/api/v1/produtos', titulo: 'produto', schema: 'Produto', criar: 'CriarProduto', atualizar: 'AtualizarProduto',
  extras: [
    ['/api/v1/produtos/garantias', 'get', {
      tags: ['Produtos'], summary: 'Garantias que vencem até a data (padrão: 30 dias)', security: SEG,
      parameters: [
        { name: 'ate', in: 'query', schema: { type: 'string', format: 'date-time' } },
        { name: 'limit', in: 'query', schema: { type: 'integer', default: 50, maximum: 100 } },
      ],
      responses: { 200: resp('Lista', { type: 'object', properties: { data: { type: 'array', items: ref('Produto') } } }), 401: ERRO },
    }],
    ['/api/v1/produtos/{id}/nota-fiscal', 'post', {
      tags: ['Produtos'], summary: 'Envia nota fiscal (pdf ou imagem). Substitui a anterior', security: SEG,
      parameters: [ID], requestBody: { required: true, content: multipart({ arquivo: arquivoBin }, ['arquivo']) },
      responses: { 201: resp('Arquivo gravado', ref('Arquivo')), 400: ERRO, 401: ERRO, 404: ERRO, 413: ERRO, 415: ERRO },
    }],
    ['/api/v1/produtos/{id}/nota-fiscal', 'delete', {
      tags: ['Produtos'], summary: 'Remove a nota fiscal', security: SEG, parameters: [ID],
      responses: { 204: removido, 401: ERRO, 404: ERRO },
    }],
  ],
});
crud({
  tag: 'Calendário', base: '/api/v1/calendario', titulo: 'registro do calendário', schema: 'Calendario',
  criar: 'CriarCalendario', atualizar: 'AtualizarCalendario', imagens: false, fisico: true,
  listaQ: [
    { name: 'de', in: 'query', description: 'Data de entrada a partir de', schema: { type: 'string', format: 'date-time' } },
    { name: 'ate', in: 'query', description: 'Data de entrada até', schema: { type: 'string', format: 'date-time' } },
    { name: 'tipo', in: 'query', description: 'Id do tipo de calendário', schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' } },
  ],
});
crud({
  tag: 'Manuais', base: '/api/v1/manuais', titulo: 'manual', schema: 'Manual', criar: 'CriarManual', atualizar: 'AtualizarManual', fisico: true,
  listaQ: [{ name: 'produto', in: 'query', schema: { type: 'string' } }],
  extras: [
    ['/api/v1/manuais/{id}/conteudo', 'post', {
      tags: ['Manuais'], summary: 'Adiciona item de texto ou link (JSON)', security: SEG, parameters: [ID],
      requestBody: { required: true, content: json({ oneOf: [ref('ItemTexto'), ref('ItemLink')] }) },
      responses: { 201: resp('Manual atualizado', ref('Manual')), 400: ERRO, 401: ERRO, 404: ERRO },
    }],
    ['/api/v1/manuais/{id}/conteudo/arquivo', 'post', {
      tags: ['Manuais'], summary: 'Adiciona item de arquivo. O tipo declarado tem que bater com o conteúdo', security: SEG,
      parameters: [ID],
      requestBody: { required: true, content: multipart({ arquivo: arquivoBin, tipo: { type: 'string', enum: ['pdf', 'imagem', 'video'] } }, ['arquivo', 'tipo']) },
      responses: { 201: resp('Arquivo gravado', ref('Arquivo')), 400: ERRO, 401: ERRO, 404: ERRO, 413: ERRO, 415: ERRO },
    }],
    ['/api/v1/manuais/{id}/conteudo/{itemId}', 'delete', {
      tags: ['Manuais'], summary: 'Remove item do conteúdo e o arquivo, se houver', security: SEG, parameters: [ID, ITEM],
      responses: { 204: removido, 401: ERRO, 404: ERRO },
    }],
  ],
});
add('/api/v1/arquivos/{chave}', 'get', {
  tags: ['Arquivos'], summary: 'Baixa um arquivo (autenticado)', security: SEG, parameters: [CHAVE],
  responses: { 200: { description: 'Conteúdo do arquivo' }, 401: ERRO, 404: ERRO },
});

// ---------- Schemas ----------
const enderecoRef = ref('Endereco');
const contatoRef = ref('Contato');
const cnpj = { type: ['string', 'null'], pattern: '^\\d{14}$', description: 'Opcional, único quando informado. null na atualização remove o campo' };
const oid = ref('ObjectIdStr');
const dt = { type: 'string', format: 'date-time' };
const bool = { type: 'boolean' };
const str = { type: 'string' };
const imgs = { type: 'array', items: ref('Arquivo') };
const fechado = (properties, required) => ({ type: 'object', properties, additionalProperties: false, ...(required ? { required } : {}) });

const schemas = {
  Erro: { type: 'object', properties: { error: { type: 'object', properties: { code: str, message: str, details: { type: 'array', items: { type: 'object' } } }, required: ['code', 'message'] } }, required: ['error'] },
  Health: { type: 'object', properties: { ok: bool, banco: { type: 'string', enum: ['conectado', 'desconectado'] } } },
  BancoOK: { type: 'object', properties: { OK: { type: 'integer', enum: [1] } } },
  BancoErro: { type: 'object', properties: { OK: { type: 'integer', enum: [0] }, erro: str } },
  Login: fechado({ email: { type: 'string', format: 'email' }, senha: str }, ['email', 'senha']),
  CriarToken: fechado({ nome: { type: 'string', maxLength: 100 }, aplicacao: { type: 'string', maxLength: 100 } }, ['nome', 'aplicacao']),
  TokenCriado: { type: 'object', properties: { token: str, nome: str, aplicacao: str } },
  Token: { type: 'object', properties: { _id: str, usuario: str, tipo: { type: 'string', enum: ['sessao', 'aplicacao'] }, nome: str, aplicacao: str, revogadoEm: { type: ['string', 'null'], format: 'date-time' }, ultimoUsoEm: { type: ['string', 'null'], format: 'date-time' }, createdAt: dt } },
  CriarUsuario: fechado({ nome: { type: 'string', maxLength: 100 }, email: { type: 'string', format: 'email' }, senha: { type: 'string', minLength: 8, maxLength: 200 }, papel: { type: 'string', enum: ['admin', 'membro'] } }, ['nome', 'email', 'senha']),
  AtualizarUsuario: fechado({ nome: { type: 'string', maxLength: 100 }, email: { type: 'string', format: 'email' }, senha: { type: 'string', minLength: 8, maxLength: 200 }, papel: { type: 'string', enum: ['admin', 'membro'] }, ativo: bool }, []),
  UsuarioResumo: { type: 'object', properties: { _id: str, nome: str, email: str, papel: { type: 'string', enum: ['admin', 'membro'] }, ativo: bool, createdAt: dt, updatedAt: dt } },
  Endereco: fechado({
    cep: { type: 'string', pattern: '^\\d{8}$' }, logradouro: str, numero: str, complemento: str, bairro: str, cidade: str,
    uf: { type: 'string', pattern: '^[A-Za-z]{2}$', description: 'Salva em maiúsculas' },
  }),
  Contato: fechado({
    telefones: { type: 'array', items: fechado({ tipo: { type: 'string', enum: ['celular', 'fixo', 'whatsapp', 'comercial'] }, numero: { type: 'string', pattern: '^\\+\\d{10,15}$', example: '+5519999999999' } }, ['tipo', 'numero']) },
    email: str, site: str, instagram: str,
  }),
  Arquivo: { type: 'object', properties: { chave: { type: 'string', example: '1e181f02-538f-4e00-aa8c-9e2de455b306.png' }, nomeOriginal: str, mime: str, tamanho: { type: 'integer' }, enviadoEm: dt } },
  ObjectIdStr: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' },
  TipoPrestador: { type: 'object', properties: { _id: str, nome: str, atendeNaCasa: bool, descricao: str, imagens: imgs, ativo: bool } },
  CriarTipoPrestador: fechado({ nome: str, atendeNaCasa: bool, descricao: str }, ['nome']),
  AtualizarTipoPrestador: fechado({ ativo: bool, nome: str, atendeNaCasa: bool, descricao: str }),
  Especialidade: { type: 'object', properties: { _id: str, nome: str, tipo: oid, descricao: str, imagens: imgs, ativo: bool } },
  CriarEspecialidade: fechado({ nome: { type: 'string', maxLength: 100 }, tipo: oid, descricao: { type: 'string', maxLength: 500 } }, ['nome', 'tipo']),
  AtualizarEspecialidade: fechado({ ativo: bool, nome: { type: 'string', maxLength: 100 }, descricao: { type: 'string', maxLength: 500 } }, []),
  Empresa: { type: 'object', properties: { _id: str, nome: str, razaoSocial: str, cnpj: str, papeis: { type: 'array', items: { type: 'string', enum: PAPEIS } }, contato: contatoRef, endereco: enderecoRef, observacoes: str, imagens: imgs, ativo: bool } },
  CriarEmpresa: fechado({ nome: str, razaoSocial: str, cnpj, papeis: { type: 'array', items: { type: 'string', enum: PAPEIS }, maxItems: 3 }, contato: contatoRef, endereco: enderecoRef, observacoes: str }, ['nome']),
  AtualizarEmpresa: fechado({ ativo: bool, nome: str, razaoSocial: str, cnpj, papeis: { type: 'array', items: { type: 'string', enum: PAPEIS } }, contato: contatoRef, endereco: enderecoRef, observacoes: str }),
  Loja: { type: 'object', properties: { _id: str, nome: str, online: bool, cnpj: str, contato: contatoRef, endereco: enderecoRef, observacoes: str, imagens: imgs, ativo: bool } },
  CriarLoja: fechado({ nome: str, online: bool, cnpj, contato: contatoRef, endereco: enderecoRef, observacoes: str }, ['nome']),
  AtualizarLoja: fechado({ ativo: bool, nome: str, online: bool, cnpj, contato: contatoRef, endereco: enderecoRef, observacoes: str }),
  Prestador: { type: 'object', properties: { _id: str, nome: str, tipos: { type: 'array', items: oid }, empresa: oid, especialidades: { type: 'array', items: oid, description: 'N especialidades; cada uma precisa pertencer a um dos tipos do prestador' },registroProfissional: { type: 'object', properties: { conselho: str, numero: str, uf: str } }, contato: contatoRef, endereco: enderecoRef, nota: { type: 'integer', minimum: 1, maximum: 5 }, observacoes: str, imagens: imgs, ativo: bool } },
  CriarPrestador: fechado({ nome: str, tipos: { type: 'array', items: oid, minItems: 1, maxItems: 10 }, empresa: oid, especialidades: { type: 'array', items: oid, maxItems: 20 },registroProfissional: fechado({ conselho: str, numero: str, uf: str }), contato: contatoRef, endereco: enderecoRef, nota: { type: ['integer', 'null'], minimum: 1, maximum: 5 }, observacoes: str }, ['nome', 'tipos']),
  AtualizarPrestador: fechado({ ativo: bool, nome: str, tipos: { type: 'array', items: oid, minItems: 1, maxItems: 10 }, empresa: oid, especialidades: { type: 'array', items: oid, maxItems: 20 },registroProfissional: { type: 'object' }, contato: contatoRef, endereco: enderecoRef, nota: { type: ['integer', 'null'], minimum: 1, maximum: 5 }, observacoes: str }),
  Produto: { type: 'object', properties: { _id: str, nome: str, categoria: str, marca: str, modelo: str, numeroSerie: str, fabricante: oid, loja: oid, dataCompra: dt, valorCentavos: { type: 'integer', minimum: 0, description: 'Valor em centavos' }, garantiaAte: dt, comodo: str, notaFiscal: ref('Arquivo'), observacoes: str, imagens: imgs, ativo: bool } },
  CriarProduto: fechado({ nome: str, categoria: str, marca: str, modelo: str, numeroSerie: str, fabricante: oid, loja: oid, dataCompra: dt, valorCentavos: { type: ['integer', 'null'], minimum: 0 }, garantiaAte: dt, comodo: str, observacoes: str }, ['nome']),
  AtualizarProduto: fechado({ ativo: bool, nome: str, categoria: str, marca: str, modelo: str, numeroSerie: str, fabricante: oid, loja: oid, dataCompra: dt, valorCentavos: { type: ['integer', 'null'], minimum: 0 }, garantiaAte: dt, comodo: str, observacoes: str }),
  TipoCalendario: { type: 'object', properties: { _id: str, nome: str, vinculo: { type: 'string', enum: ['prestador', 'produto', 'nenhum'] }, descricao: str, imagens: imgs, ativo: bool } },
  CriarTipoCalendario: fechado({ nome: str, vinculo: { type: 'string', enum: ['prestador', 'produto', 'nenhum'] }, descricao: str }, ['nome']),
  AtualizarTipoCalendario: fechado({ ativo: bool, nome: str, descricao: str }),
  Calendario: { type: 'object', properties: { _id: str, tipo: oid, entrada: dt, saida: dt, prestador: oid, produto: oid, loja: oid, titulo: str, descricao: str, valorCentavos: { type: 'integer', minimum: 0 }, status: { type: 'string', enum: STATUS_ENUM } } },
  CriarCalendario: fechado({ tipo: oid, entrada: dt, saida: { type: ['string', 'null'], format: 'date-time' }, prestador: oid, produto: oid, loja: oid, titulo: str, descricao: str, valorCentavos: { type: ['integer', 'null'], minimum: 0 }, status: { type: 'string', enum: STATUS_ENUM } }, ['tipo', 'entrada']),
  AtualizarCalendario: fechado({ ativo: bool, entrada: dt, saida: { type: ['string', 'null'], format: 'date-time' }, prestador: oid, produto: oid, loja: oid, titulo: str, descricao: str, valorCentavos: { type: ['integer', 'null'], minimum: 0 }, status: { type: 'string', enum: STATUS_ENUM } }),
  ItemTexto: fechado({ tipo: { type: 'string', enum: ['texto'] }, texto: { type: 'string', maxLength: 20000 } }, ['tipo', 'texto']),
  ItemLink: fechado({ tipo: { type: 'string', enum: ['link'] }, url: { type: 'string', pattern: '^https://\\S+$' } }, ['tipo', 'url']),
  ItemManual: { type: 'object', description: 'Campo exigido pelo tipo: texto, url (link) ou arquivo (pdf, imagem, video)', properties: { _id: str, tipo: { type: 'string', enum: ['texto', 'pdf', 'imagem', 'video', 'link'] }, texto: str, url: str, arquivo: ref('Arquivo') } },
  Manual: { type: 'object', properties: { _id: str, produto: oid, titulo: str, conteudo: { type: 'array', items: ref('ItemManual') }, imagens: imgs } },
  CriarManual: fechado({ produto: oid, titulo: { type: 'string', minLength: 1 } }, ['produto', 'titulo']),
  AtualizarManual: fechado({ ativo: bool, produto: oid, titulo: { type: 'string', minLength: 1 } }),
};

const doc = {
  openapi: '3.1.0',
  info: {
    title: 'casa-api',
    version: '0.1.0',
    description: 'API pessoal para prestadores, produtos, manuais e calendário da casa. Exceto /health, /health/banco e /api/v1/auth/login, todas as rotas exigem Bearer token. Erros: { error: { code, message, details? } }. Datas em ISO 8601 (UTC). Valores monetários em centavos.',
  },
  servers: [{ url: 'http://127.0.0.1:3270', description: 'Local (ajuste a porta do .env)' }],
  tags: [
    { name: 'Sistema' }, { name: 'Auth' }, { name: 'Admin' }, { name: 'Tipos de prestador' }, { name: 'Empresas' },
    { name: 'Lojas' }, { name: 'Especialidades' }, { name: 'Prestadores' }, { name: 'Produtos' }, { name: 'Calendário' }, { name: 'Manuais' }, { name: 'Arquivos' },
  ],
  paths,
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'JWT HS256 sem expiração, revogável pela API' },
    },
    responses: { Erro: { description: 'Erro', content: json(ref('Erro')) } },
    schemas,
  },
};

const saida = new URL('../openapi.json', import.meta.url);
fs.writeFileSync(saida, JSON.stringify(doc, null, 2) + '\n');
const total = Object.values(paths).reduce((t, m) => t + Object.keys(m).length, 0);
console.log('operações:', total, 'caminhos:', Object.keys(paths).length);
