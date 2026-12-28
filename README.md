# 🏠 CASA

## Compras e Acompanhamento de Serviços Automatizados

API pessoal para registrar e acompanhar o que envolve a casa: prestadores de serviço, produtos adquiridos, empresas, lojas, manuais e calendário de visitas e compras.

Uso pessoal e familiar, com poucos usuários. As decisões de projeto estão em [CLAUDE.md](CLAUDE.md), que é a referência principal.

## Stack

- Node.js 22 LTS, ESM
- Express 5
- MongoDB (banco `CASA`) com Mongoose 8
- Autenticação com JWT Bearer, sem expiração, revogável pela collection `tokens`
- Senhas com argon2id
- Testes com Vitest, Supertest e MongoDB em memória

## Pré-requisitos

- Node.js 22 ou superior
- Um MongoDB acessível (local, ou a string de conexão do seu servidor)

## Configuração

1. Instale as dependências:

   ```
   npm install
   ```

2. Crie o `.env` a partir do exemplo:

   ```
   copy .env.example .env
   ```

3. Preencha, pelo menos:
   - `MONGODB_URI`: string de conexão do MongoDB
   - `JWT_SECRET`: texto aleatório com 32 caracteres ou mais

   Gerar um segredo:

   ```
   node -e "import('crypto').then(c=>console.log(c.randomBytes(48).toString('base64url')))"
   ```

O `.env` nunca vai para o Git. A aplicação não sobe se alguma variável obrigatória estiver errada, e a mensagem de erro mostra só o nome da variável.

### Variáveis

| Variável              | Padrão                        | Descrição                                                  |
| --------------------- | ----------------------------- | ---------------------------------------------------------- |
| `NODE_ENV`            | `development`                 | `development`, `production` ou `test`                      |
| `PORT`                | `3000`                        | Porta da API                                               |
| `HOST`                | `127.0.0.1`                   | Endereço de escuta. Em produção, fica atrás do proxy HTTPS |
| `MONGODB_URI`         | (obrigatória)                 | String de conexão do MongoDB                               |
| `MONGODB_DB`          | `CASA`                        | Nome do banco                                              |
| `JWT_SECRET`          | (obrigatória, 32+ caracteres) | Segredo de assinatura dos tokens                           |
| `CORS_ORIGINS`        | vazio                         | Origens do front-end, separadas por vírgula                |
| `UPLOAD_DIR`          | `./uploads`                   | Pasta dos arquivos enviados (fora do Git)                  |
| `UPLOAD_MAX_MB`       | `20`                          | Limite de imagens e PDFs                                   |
| `UPLOAD_VIDEO_MAX_MB` | `200`                         | Limite de vídeos                                           |
| `LOG_LEVEL`           | `info`                        | Nível do log (pino)                                        |

## Primeiro usuário

Não existe cadastro público. Crie o primeiro usuário pelo script:

```
npm run user:create
```

O script pede nome, e-mail, senha (mínimo 8 caracteres) e papel (`admin` ou `membro`, padrão `admin`).

## Rodar

Desenvolvimento, com recarga automática (nodemon):

```
npm run dev
```

Produção, só via PM2 na VPS:

```
pm2 start ecosystem.config.cjs
```

## Testar a conexão

Com a API no ar (`npm run dev` em outro terminal), o comando abaixo testa as duas rotas usando `PORT` e `HOST` do `.env`:

```
npm run check
```

Duas rotas sem autenticação:

- `GET /health`: diz se a API está no ar e o estado da conexão com o banco.
- `GET /health/banco`: faz um `ping` no banco (o equivalente a `select 1 as OK`). Responde `200` com `{ "OK": 1 }`, ou `503` com `{ "OK": 0 }` se o banco estiver fora.

```
curl http://127.0.0.1:3000/health/banco
```

Troque a porta se o seu `.env` usar outra.

## Autenticação

Todas as rotas, exceto `/health`, `/health/banco` e `/api/v1/auth/login`, exigem o cabeçalho `Authorization: Bearer <token>`.

| Método   | Rota                   | Quem        | Descrição                                                                                                                                                                                                |
| -------- | ---------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`   | `/api/v1/auth/login`   | público     | `{ email, senha }` → `{ token }`. Até 5 tentativas erradas a cada 15 min, por IP e e-mail                                                                                                                |
| `POST`   | `/api/v1/auth/logout`  | autenticado | Revoga o token usado                                                                                                                                                                                     |
| `POST`   | `/api/v1/tokens`       | admin       | `{ nome, aplicacao }` → token de aplicação. O token aparece só nessa resposta                                                                                                                            |
| `GET`    | `/api/v1/tokens`       | admin       | Lista os tokens ativos, paginado (`?page=1&limit=20`)                                                                                                                                                    |
| `DELETE` | `/api/v1/tokens/:id`   | admin       | Revoga um token                                                                                                                                                                                          |
| `GET`    | `/api/v1/usuarios`     | admin       | Lista usuários, sem senha. `?q=`, `?ativo=`                                                                                                                                                              |
| `GET`    | `/api/v1/usuarios/:id` | admin       | Busca um usuário                                                                                                                                                                                         |
| `POST`   | `/api/v1/usuarios`     | admin       | `{ nome, email, senha (mín. 8), papel? }`. Não existe cadastro público                                                                                                                                   |
| `PATCH`  | `/api/v1/usuarios/:id` | admin       | Altera `nome`, `email`, `papel`, `senha` ou `ativo`. `ativo: false` corta o acesso na hora. Trocar a senha encerra os outros tokens do usuário. Ninguém altera a própria conta para desativada ou membro |

Erros seguem o formato `{ "error": { "code", "message", "details?" } }`.

## Cadastros e arquivos

Todas as rotas abaixo exigem token. Listas aceitam `?page=1&limit=20`, `?q=` (busca pelo nome) e `?ativo=`.

| Recurso                         | Rotas                                                       | Observação                                       |
| ------------------------------- | ----------------------------------------------------------- | ------------------------------------------------ |
| `/api/v1/tipos-prestador`       | CRUD                                                        | exclusão lógica                                  |
| `/api/v1/empresas`              | CRUD                                                        | CNPJ opcional, único quando informado            |
| `/api/v1/lojas`                 | CRUD                                                        | loja física exige endereço                       |
| `/api/v1/prestadores`           | CRUD                                                        | exige ao menos um tipo                           |
| `/api/v1/produtos`              | CRUD, `GET /garantias?ate=`, `POST/DELETE /:id/nota-fiscal` | valor em centavos; garantias vencendo            |
| `/api/v1/calendario`            | CRUD, `?de=&ate=&tipo=`                                     | exclusão física                                  |
| `/api/v1/manuais`               | CRUD, `/:id/conteudo`, `/:id/conteudo/arquivo`              | texto, link, pdf, imagem ou vídeo no mesmo campo |
| `/api/v1/<recurso>/:id/imagens` | `POST` (campo `arquivo`), `DELETE /:chave`                  | até 10 por registro                              |
| `/api/v1/arquivos/:chave`       | `GET`                                                       | download autenticado                             |

Upload: o tipo é conferido pelo conteúdo do arquivo, não pela extensão. Imagens: jpeg, png, webp, heic. PDF: pdf. Vídeo: mp4, webm. Limites: `UPLOAD_MAX_MB` (imagem e PDF) e `UPLOAD_VIDEO_MAX_MB` (vídeo).

## Testes

```
npm test
```

Os testes usam um MongoDB em memória e nunca tocam no banco real. Na primeira execução, o `mongodb-memory-server` baixa o binário do `mongod`.

## Qualidade de código

```
npm run lint      # ESLint
npm run format    # Prettier
```

## Estrutura

```
src/
├─ app.js              # monta o Express, sem listen (usado pelos testes)
├─ server.js           # conecta no banco e faz listen
├─ config/env.js       # lê e valida o .env
├─ db/mongoose.js      # conexão e ping
├─ middlewares/        # auth, errorHandler, notFound
├─ modules/
│  ├─ auth/            # login e logout
│  ├─ tokens/          # tokens de sessão e de aplicação
│  └─ usuarios/        # usuários (CRUD para admin, desativação)
├─ shared/             # erros, senhas
└─ utils/              # logger
scripts/criar-usuario.js
tests/
```

Os demais módulos (prestadores, empresas, lojas, produtos, manuais, calendário e arquivos) estão descritos no [CLAUDE.md](CLAUDE.md) e ainda não foram implementados.

## Pendências

- Proxy e HTTPS na VPS (Nginx ou Caddy).
- Backup do banco e da pasta de uploads, adiado.
- Dockerfile, ainda não planejado.
