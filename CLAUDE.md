# CLAUDE.md — casa-api

Guia para o Claude (e para quem mais mexer neste repositório). Leia antes de escrever código.

## Objetivo

API REST para registrar e acompanhar o que envolve a casa:

- **Prestadores de serviço**, inclusive quem não visita a casa (médicos, dentistas, contadores). Por isso guardamos telefone, endereço, registro profissional etc.
- **Produtos adquiridos** (geladeira, fogão, inversor solar…), com loja, garantia, nota fiscal e manuais. Mauais podem ser PDFs, link de videos,videos, imagens ou texto. Um produto pode ter N manuais
- **Empresas** e **lojas** ligadas a prestadores e produtos.
- **Calendário** de visitas de prestadores e de compras.

Uso pessoal/familiar, poucos usuários. Prioridade: dados corretos, código simples e seguro.

## Stack

| Item      | Escolha                                                                 |
| --------- | ----------------------------------------------------------------------- |
| Runtime   | Node.js 22 LTS, ESM (`"type": "module"`)                                |
| HTTP      | Express 5                                                               |
| Banco     | MongoDB, banco `CASA`, via Mongoose 8                                   |
| Validação | zod (entrada da API) + validação do schema Mongoose (garantia no banco) |
| Auth      | JWT Bearer (`jsonwebtoken`), senhas com `argon2`                        |
| Upload    | `multer` (disco) + `file-type` (confere o tipo real pelo conteúdo)      |
| Segurança | `helmet`, `cors` (lista de origens), `express-rate-limit`               |
| Log       | `pino` + `pino-http` (nunca logar token, senha ou corpo de upload)      |
| Testes    | `vitest` + `supertest` + `mongodb-memory-server`                        |
| Qualidade | ESLint (flat config) + Prettier                                         |
| Produção  | PM2 na VPS (Ubuntu 24.04). Docker fica para depois (TBD)                |

Configuração lida com `node --env-file=.env` (sem `dotenv`).

## Estrutura de pastas

```
casa-api/
├─ src/
│  ├─ app.js              # monta o Express (sem listen), usado pelos testes
│  ├─ server.js           # conecta no Mongo e faz listen
│  ├─ config/env.js       # lê e valida process.env com zod; falha no boot se faltar algo
│  ├─ db/mongoose.js      # conexão, dbName CASA
│  ├─ middlewares/        # auth, errorHandler, validate, upload, notFound
│  ├─ modules/
│  │  ├─ auth/            # login, logout, middleware de verificação
│  │  ├─ tokens/          # emitir, listar e revogar tokens de aplicações
│  │  ├─ usuarios/
│  │  ├─ tiposPrestador/
│  │  ├─ prestadores/
│  │  ├─ empresas/
│  │  ├─ lojas/
│  │  ├─ produtos/
│  │  ├─ manuais/
│  │  ├─ calendario/
│  │  └─ arquivos/        # download autenticado de arquivos
│  ├─ shared/
│  │  ├─ schemas/         # sub-schemas: endereco, contato, arquivo
│  │  ├─ storage/         # driver de armazenamento (local hoje, S3 depois)
│  │  └─ errors.js        # AppError e códigos
│  └─ utils/
├─ scripts/
│  └─ criar-usuario.js    # cria o primeiro usuário (não existe cadastro público)
├─ tests/
├─ uploads/               # só em dev; em produção UPLOAD_DIR fica fora do repo
├─ .env.example
├─ ecosystem.config.cjs   # PM2
└─ package.json
```

Cada módulo segue o mesmo padrão:

```
modules/produtos/
├─ produto.model.js       # schema Mongoose
├─ produto.schemas.js     # schemas zod (create, update, query)
├─ produto.service.js     # regra de negócio, acesso ao banco
├─ produto.controller.js  # req/res, sem regra de negócio
└─ produto.routes.js
```

## Convenções

- Código em inglês técnico quando é infraestrutura (`authMiddleware`, `errorHandler`); nomes de domínio em português (`prestador`, `produto`, `garantiaAte`), iguais aos campos do banco.
- Collections no plural, camelCase: `prestadores`, `tiposPrestador`, `tiposCalendario`, `empresas`, `lojas`, `produtos`, `manuais`, `calendario`, `usuarios`, `tokens`. Models no singular (`Prestador`).
- `async/await` sempre; erros sobem para o `errorHandler` (Express 5 já repassa rejeições).
- Controllers finos; regra no service; nada de query Mongoose no controller.
- Toda entrada passa por zod (`body`, `params`, `query`). Campos desconhecidos são rejeitados (`.strict()`).
- Nunca usar `req.body` direto em `find`/`update` (evita injeção de operadores `# CLAUDE.md — casa-api

Guia para o Claude (e para quem mais mexer neste repositório). Leia antes de escrever código.

## Objetivo

API REST para registrar e acompanhar o que envolve a casa:

- **Prestadores de serviço**, inclusive quem não visita a casa (médicos, dentistas, contadores). Por isso guardamos telefone, endereço, registro profissional etc.
- **Produtos adquiridos** (geladeira, fogão, inversor solar…), com loja, garantia, nota fiscal e manuais. Mauais podem ser PDFs, link de videos,videos, imagens ou texto. Um produto pode ter N manuais
- **Empresas** e **lojas** ligadas a prestadores e produtos.
- **Calendário** de visitas de prestadores e de compras.

Uso pessoal/familiar, poucos usuários. Prioridade: dados corretos, código simples e seguro.

## Stack

| Item      | Escolha                                                                 |
| --------- | ----------------------------------------------------------------------- |
| Runtime   | Node.js 22 LTS, ESM (`"type": "module"`)                                |
| HTTP      | Express 5                                                               |
| Banco     | MongoDB, banco `CASA`, via Mongoose 8                                   |
| Validação | zod (entrada da API) + validação do schema Mongoose (garantia no banco) |
| Auth      | JWT Bearer (`jsonwebtoken`), senhas com `argon2`                        |
| Upload    | `multer` (disco) + `file-type` (confere o tipo real pelo conteúdo)      |
| Segurança | `helmet`, `cors` (lista de origens), `express-rate-limit`               |
| Log       | `pino` + `pino-http` (nunca logar token, senha ou corpo de upload)      |
| Testes    | `vitest` + `supertest` + `mongodb-memory-server`                        |
| Qualidade | ESLint (flat config) + Prettier                                         |
| Produção  | PM2 na VPS (Ubuntu 24.04). Docker fica para depois (TBD)                |

Configuração lida com `node --env-file=.env` (sem `dotenv`).

## Estrutura de pastas

```
casa-api/
├─ src/
│  ├─ app.js              # monta o Express (sem listen), usado pelos testes
│  ├─ server.js           # conecta no Mongo e faz listen
│  ├─ config/env.js       # lê e valida process.env com zod; falha no boot se faltar algo
│  ├─ db/mongoose.js      # conexão, dbName CASA
│  ├─ middlewares/        # auth, errorHandler, validate, upload, notFound
│  ├─ modules/
│  │  ├─ auth/            # login, logout, middleware de verificação
│  │  ├─ tokens/          # emitir, listar e revogar tokens de aplicações
│  │  ├─ usuarios/
│  │  ├─ tiposPrestador/
│  │  ├─ prestadores/
│  │  ├─ empresas/
│  │  ├─ lojas/
│  │  ├─ produtos/
│  │  ├─ manuais/
│  │  ├─ calendario/
│  │  └─ arquivos/        # download autenticado de arquivos
│  ├─ shared/
│  │  ├─ schemas/         # sub-schemas: endereco, contato, arquivo
│  │  ├─ storage/         # driver de armazenamento (local hoje, S3 depois)
│  │  └─ errors.js        # AppError e códigos
│  └─ utils/
├─ scripts/
│  └─ criar-usuario.js    # cria o primeiro usuário (não existe cadastro público)
├─ tests/
├─ uploads/               # só em dev; em produção UPLOAD_DIR fica fora do repo
├─ .env.example
├─ ecosystem.config.cjs   # PM2
└─ package.json
```

Cada módulo segue o mesmo padrão:

```
modules/produtos/
├─ produto.model.js       # schema Mongoose
├─ produto.schemas.js     # schemas zod (create, update, query)
├─ produto.service.js     # regra de negócio, acesso ao banco
├─ produto.controller.js  # req/res, sem regra de negócio
└─ produto.routes.js
```

## Convenções

- Código em inglês técnico quando é infraestrutura (`authMiddleware`, `errorHandler`); nomes de domínio em português (`prestador`, `produto`, `garantiaAte`), iguais aos campos do banco.
- Collections no plural, camelCase: `prestadores`, `tiposPrestador`, `empresas`, `lojas`, `produtos`, `manuais`, `calendario`, `usuarios`, `tokens`. Models no singular (`Prestador`).
- `async/await` sempre; erros sobem para o `errorHandler` (Express 5 já repassa rejeições).
- Controllers finos; regra no service; nada de query Mongoose no controller.
- Toda entrada passa por zod (`body`, `params`, `query`). Campos desconhecidos são rejeitados (`.strict()`).
- Nunca usar `req.body` direto em `find`/`update` (evita injeção de operadores `$`). Ativar `mongoose.set('sanitizeFilter', true)`. Com isso ativo, operadores escritos pelo próprio código (`$gte`, `$in`, `$lt`) precisam ir dentro de `mongoose.trusted({ ... })`, senão viram `$eq` e quebram o cast.
- Datas sempre em UTC no banco, ISO 8601 na API. O cliente converte para `America/Sao_Paulo`.
- Dinheiro em centavos, inteiro (`valorCentavos`).
- Todos os schemas com `timestamps: true`.
- Exclusão lógica (`ativo: false`) em prestadores, empresas, lojas, produtos, tipos e usuários. `DELETE` físico só em `manuais`, `calendario` e arquivos.
- Desativar usuário (`ativo: false`) bloqueia o login e faz o middleware recusar (401) todos os tokens dele, mesmo os não revogados. Não há `DELETE` de usuário. Quem desativa é sempre um admin, e ninguém desativa a própria conta.
- CRUD de usuários só para admin: `GET /api/v1/usuarios`, `GET /:id`, `POST /` (nome, email, senha ≥ 8, papel) e `PATCH /:id` (nome, email, papel, senha, ativo). Senha nunca sai na resposta. Trocar a senha de outro usuário revoga os tokens dele. Admin não desativa nem rebaixa a própria conta.
- Commits pequenos, mensagem em português no imperativo ("Adiciona rota de manuais").

## Variáveis de ambiente

`.env.example` (o `.env` real nunca vai para o Git):

```
NODE_ENV=development
PORT=3271
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=CASA
JWT_SECRET=troque-por-32-bytes-aleatorios-ou-mais
CORS_ORIGINS=http://localhost:5173
UPLOAD_DIR=./uploads
UPLOAD_MAX_MB=20
UPLOAD_VIDEO_MAX_MB=200
LOG_LEVEL=info
```

`src/config/env.js` valida tudo isso no boot; segredo JWT com menos de 32 caracteres derruba a aplicação.

## Autenticação (JWT Bearer, sem expiração)

O token não expira, porque outras aplicações vão consumir a API. Para não ficar sem controle, **todo token tem um `jti` registrado na collection `tokens` e pode ser revogado**.

- `POST /api/v1/auth/login` → `{ email, senha }` → `{ token }`. Cria um registro em `tokens` com `tipo: 'sessao'`.
- `POST /api/v1/auth/logout` → revoga o token usado na requisição.
- `POST /api/v1/tokens` (admin) → `{ nome, aplicacao }` → `{ token }` para uma aplicação cliente (`tipo: 'aplicacao'`). O token só é mostrado nessa resposta.
- `GET /api/v1/tokens` (admin) → lista tokens ativos, sem o token em si.
- `DELETE /api/v1/tokens/:id` (admin) → revoga.
- Rotas protegidas exigem `Authorization: Bearer <token>`. Todas as rotas, exceto `/auth/login` e `/health`, são protegidas.
- JWT HS256 **sem `exp`**, payload mínimo `{ sub: usuarioId, jti, papel }`. Verificar sempre com `algorithms: ['HS256']`.
- O middleware valida a assinatura e depois busca o `jti` em `tokens`: revogado ou inexistente → 401. Atualiza `ultimoUsoEm` no máximo uma vez por minuto por token.
- Trocar `JWT_SECRET` invalida todos os tokens de uma vez (plano de emergência).
- Senha com argon2id. Rate limit forte no login (ex.: 5 tentativas / 15 min por IP + e-mail).
- Sem cadastro público: o primeiro usuário é criado por `scripts/criar-usuario.js`.

### `tokens`

| Campo       | Tipo                      | Obs.                                       |
| ----------- | ------------------------- | ------------------------------------------ |
| jti         | String                    | uuid, único, indexado                      |
| usuario     | ObjectId → usuarios       | dono do token                              |
| tipo        | `'sessao' \| 'aplicacao'` |                                            |
| nome        | String                    | ex.: "SarnentoZap", "Celular do Francisco" |
| revogadoEm  | Date                      | null = ativo                               |
| ultimoUsoEm | Date                      |                                            |

## Modelo de dados

### Sub-schemas compartilhados (`src/shared/schemas`)

```js
endereco = {
  cep: String, // só dígitos, 8
  logradouro: String,
  numero: String,
  complemento: String,
  bairro: String,
  cidade: String,
  uf: String, // 2 letras
};

contato = {
  telefones: [{ tipo: 'celular' | 'fixo' | 'whatsapp' | 'comercial', numero: String }], // E.164, ex. +5519999999999
  email: String,
  site: String,
  instagram: String,
};

arquivo = {
  // metadados; o binário fica no storage
  chave: String, // id gerado (uuid) + extensão, nunca o nome original
  nomeOriginal: String,
  mime: String,
  tamanho: Number, // bytes
  enviadoEm: Date,
};
```

### Imagens e arquivos

Todas as collections, **exceto `calendario`**, têm `imagens: [arquivo]` (máx. 10 por documento).

Abordagem escolhida: **binário em disco na VPS** (`UPLOAD_DIR`, fora da pasta do código), **metadados no Mongo**. Motivos: manuais em vídeo são grandes demais para guardar no documento; GridFS deixa o banco pesado e o backup lento; disco é o mais simples para a VPS atual. O acesso passa por um driver em `src/shared/storage` com a interface `salvar`, `ler`, `remover`, para trocar por S3/R2 depois sem mexer nos módulos.

Regras:

- Upload: `POST /api/v1/<recurso>/:id/imagens` (multipart, campo `arquivo`); remoção: `DELETE /api/v1/<recurso>/:id/imagens/:chave`.
- Tipo conferido pelo conteúdo (`file-type`), não pela extensão. Imagens aceitas: jpeg, png, webp, heic. Manual: também pdf e mp4/webm.
- Limites: `UPLOAD_MAX_MB` (imagem/pdf) e `UPLOAD_VIDEO_MAX_MB` (vídeo).
- Download só autenticado: `GET /api/v1/arquivos/:chave`. Nada de `express.static` público em `uploads/`.
- Ao remover o documento ou a imagem, remover o arquivo do storage.

### `usuarios`

| Campo     | Tipo                  | Obs.                          |
| --------- | --------------------- | ----------------------------- |
| nome      | String                | obrigatório                   |
| email     | String                | obrigatório, único, minúsculo |
| senhaHash | String                | argon2id, `select: false`     |
| papel     | `'admin' \| 'membro'` | default `membro`              |
| ativo     | Boolean               | default true                  |

### `tiposPrestador`

| Campo        | Tipo      | Obs.                                                    |
| ------------ | --------- | ------------------------------------------------------- |
| nome         | String    | obrigatório, único (ex.: Eletricista, Médico, Dentista) |
| atendeNaCasa | Boolean   | se o serviço costuma ser feito na casa                  |
| descricao    | String    |                                                         |
| imagens      | [arquivo] |                                                         |
| ativo        | Boolean   |                                                         |

### `especialidades`

Especialidade de um tipo de prestador (ex.: tipo Médico → especialidade Oncologista). Um tipo tem N especialidades; um prestador pode ter N especialidades, todas de algum dos seus tipos.

| Campo     | Tipo                 | Obs.                                              |
| --------- | -------------------- | ------------------------------------------------- |
| nome      | String               | obrigatório, único dentro do mesmo tipo           |
| tipo      | ObjectId → tiposPrestador | obrigatório, não muda depois de criada       |
| descricao | String               |                                                   |
| imagens   | [arquivo]            |                                                   |
| ativo     | Boolean              |                                                   |

Índice: `{ tipo: 1, nome: 1 }` único. Listagem aceita `?tipo=<id>`. Exclusão lógica.

### `empresas`

Pessoa jurídica: empresa de um prestador, fabricante ou assistência técnica.

| Campo       | Tipo                                              | Obs.                                                |
| ----------- | ------------------------------------------------- | --------------------------------------------------- |
| nome        | String                                            | obrigatório                                         |
| razaoSocial | String                                            |                                                     |
| cnpj        | String                                            | 14 dígitos, opcional, único quando presente (índice único parcial, ver nota) |
| papeis      | [`'prestadora' \| 'fabricante' \| 'assistencia'`] |                                                     |
| contato     | contato                                           |                                                     |
| endereco    | endereco                                          |                                                     |
| observacoes | String                                            |                                                     |
| imagens     | [arquivo]                                         | logo, fachada                                       |
| ativo       | Boolean                                           |                                                     |

> **CNPJ opcional:** o índice é `unique` com `partialFilterExpression: { cnpj: { $type: "string" } }`, não `sparse`. Nunca gravar `cnpj: null`: remover o campo (`$unset`). Assim várias empresas ou lojas podem ficar sem CNPJ.

### `prestadores`

| Campo                | Tipo                                               | Obs.                      |
| -------------------- | -------------------------------------------------- | ------------------------- |
| nome                 | String                                             | obrigatório               |
| tipos                | [ObjectId → tiposPrestador]                        | ao menos 1                |
| empresa              | ObjectId → empresas                                | opcional                  |
| especialidades       | [ObjectId → especialidades]                        | N, opcional. Cada uma precisa pertencer a um dos `tipos` do prestador |
| registroProfissional | `{ conselho: String, numero: String, uf: String }` | CRM, CRO, CREA… opcional  |
| contato              | contato                                            |                           |
| endereco             | endereco                                           | consultório, oficina etc. |
| nota                 | Number 1–5                                         | avaliação, opcional       |
| observacoes          | String                                             |                           |
| imagens              | [arquivo]                                          |                           |
| ativo                | Boolean                                            |                           |

Índices: `{ nome: 'text', observacoes: 'text' }`, `{ tipos: 1 }`.

### `lojas`

| Campo       | Tipo      | Obs.                   |
| ----------- | --------- | ---------------------- |
| nome        | String    | obrigatório            |
| online      | Boolean   | loja virtual ou física |
| cnpj        | String    | opcional, único quando presente (índice único parcial, ver nota) |
| contato     | contato   |                        |
| endereco    | endereco  | opcional se `online`   |
| observacoes | String    |                        |
| imagens     | [arquivo] |                        |
| ativo       | Boolean   |                        |

### `produtos` (antiga "coisa")

Bem adquirido para a casa: eletrodoméstico, equipamento, móvel.

| Campo         | Tipo                | Obs.                                      |
| ------------- | ------------------- | ----------------------------------------- |
| nome          | String              | obrigatório (ex.: "Geladeira da cozinha") |
| categoria     | String              | ex.: eletrodoméstico, energia, móvel      |
| marca         | String              |                                           |
| modelo        | String              |                                           |
| numeroSerie   | String              |                                           |
| fabricante    | ObjectId → empresas | opcional                                  |
| loja          | ObjectId → lojas    | onde comprou                              |
| dataCompra    | Date                |                                           |
| valorCentavos | Number (int ≥ 0)    |                                           |
| garantiaAte   | Date                | permite listar garantias vencendo         |
| comodo        | String              | onde fica na casa                         |
| notaFiscal    | arquivo             | pdf ou imagem                             |
| observacoes   | String              |                                           |
| imagens       | [arquivo]           |                                           |
| ativo         | Boolean             | false = descartado/vendido                |

Índices: `{ garantiaAte: 1 }`, `{ loja: 1 }`, texto em `nome`, `marca`, `modelo`.

### `manuais`

| Campo    | Tipo                                  | Obs.                                                                 |
| -------- | ------------------------------------- | -------------------------------------------------------------------- |
| produto  | ObjectId → produtos                   | obrigatório                                                          |
| titulo   | String                                | obrigatório                                                          |
| conteudo | [itemManual]                          | lista; pode começar vazia e os itens entram depois. Um único campo aceita todos os tipos abaixo  |
| imagens  | [arquivo]                             | capa, prints                                                         |

Cada `itemManual` tem `tipo` e o campo que o tipo exige:

| tipo     | Exige                                        | Obs.                                  |
| -------- | -------------------------------------------- | ------------------------------------- |
| `texto`  | `texto` (String)                           | instruções digitadas, sem arquivo     |
| `pdf`    | `arquivo`                                  | conferido pelo conteúdo (file-type)   |
| `imagem` | `arquivo`                                  | jpeg, png, webp, heic                 |
| `video`  | `arquivo`                                  | mp4 ou webm, limite `UPLOAD_VIDEO_MAX_MB` |
| `link`   | `url` (só `https`)                     | ex.: vídeo no YouTube                 |

Itens `texto` e `link` entram por `POST /api/v1/manuais/:id/conteudo` (JSON). Arquivos entram por `POST /api/v1/manuais/:id/conteudo/arquivo` (multipart, campos `arquivo` e `tipo`). Remover item: `DELETE /api/v1/manuais/:id/conteudo/:itemId`.

Validação: o schema Mongoose confere que o campo exigido pelo `tipo` existe. Um item pode ter só o que o tipo pede.

Índice: `{ produto: 1 }`.

### `calendario`

Um registro por entrada do calendário (visita, compra ou outro tipo cadastrado). **Sem imagens.**

### `tiposCalendario`

Cadastro dos tipos de lançamento (ex.: Visita de prestador, Compra, Manutenção). O `vinculo` diz qual referência o lançamento exige: `prestador`, `produto` ou `nenhum`. O vínculo não muda depois de criado.

| Campo     | Tipo                                   | Obs.                    |
| --------- | -------------------------------------- | ----------------------- |
| nome      | String                                 | obrigatório, único      |
| vinculo   | `'prestador' \| 'produto' \| 'nenhum'` | default `nenhum`        |
| descricao | String                                 |                         |
| imagens   | [arquivo]                              |                         |
| ativo     | Boolean                                | exclusão lógica         |

Listagem do calendário aceita `?tipo=<id>`. Tipo desativado não aceita lançamento novo.

| Campo         | Tipo                                       | Obs.                              |
| ------------- | ------------------------------------------ | --------------------------------- |
| tipo          | ObjectId → tiposCalendario                 | obrigatório. Não muda depois      |
| entrada       | Date                                       | obrigatório (data e hora)         |
| saida         | Date                                       | opcional, precisa ser ≥ `entrada` |
| prestador     | ObjectId → prestadores                     | obrigatório se o tipo tem vínculo `prestador` |
| produto       | ObjectId → produtos                        | obrigatório se o tipo tem vínculo `produto`   |
| loja          | ObjectId → lojas                           | opcional                          |
| titulo        | String                                     |                                   |
| descricao     | String                                     | o que foi feito/comprado          |
| valorCentavos | Number                                     | custo da visita ou da compra      |
| status        | `'agendado' \| 'realizado' \| 'cancelado'` | default `agendado`                |

Índices: `{ entrada: -1 }`, `{ prestador: 1, entrada: -1 }`, `{ produto: 1 }`.
Filtro de período: `GET /api/v1/calendario?de=2026-12-01&ate=2026-12-31`.

## Padrões da API

- Prefixo `/api/v1`. Recursos: `GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `DELETE /:id`.
- Listas paginadas: `?page=1&limit=20` (limit máx. 100), `?q=` para busca de texto, `?ativo=true` por padrão.
- Resposta de lista: `{ data: [...], page, limit, total }`.
- Erro: `{ error: { code: 'VALIDATION_ERROR', message, details? } }`. Nunca devolver stack em produção.
- Status: 400 validação, 401 sem token/token inválido, 403 sem permissão, 404, 409 duplicado (erro 11000 do Mongo), 413 arquivo grande, 415 tipo de arquivo não aceito.
- `ObjectId` inválido em `:id` → 400, não 500.
- `GET /health` sem auth, devolve `{ ok: true }` e estado da conexão com o banco.

## Testes

- `vitest` + `supertest` contra `app.js`, banco em memória (`mongodb-memory-server`). Nenhum teste toca o banco real.
- Cobrir por módulo: validação (400), auth (401 sem token, token inválido, token revogado), CRUD feliz, 404, duplicado (409), upload aceito e recusado por tipo/tamanho.
- Storage de arquivos em pasta temporária nos testes.

## Comandos (TBD — `package.json` ainda não existe)

Planejados:

```
npm run dev          # nodemon (ver nodemon.json)

npm test             # vitest run
npm run test:watch   # vitest
npm run lint         # eslint .
npm run format       # prettier --write .
npm run user:create  # node --env-file=.env scripts/criar-usuario.js
```

Produção: `pm2 start ecosystem.config.cjs` (TBD).

## Pendências / TBD

- Proxy na VPS (Nginx ou Caddy) e HTTPS: o dono resolve direto na VPS, fora do código.
- A string de conexão do Mongo fica no `.env` (`MONGODB_URI`), nunca no código.
- Backup do banco e da pasta `UPLOAD_DIR`: adiado, sem projeto por enquanto.
- Dockerfile e docker-compose.
- Front-end ou cliente que vai consumir a API.

## O que não fazer

- Não commitar `.env`, uploads ou segredos.
- Não servir uploads em rota pública.
- Não aceitar arquivo sem conferir o tipo real.
- Não criar endpoint de cadastro público de usuário.
- Não guardar CPF de prestador sem necessidade.
