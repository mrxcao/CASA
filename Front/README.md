# Front (casa)

Interface web que consome a API `casa-api`. Roda em um servidor web separado da API.

## Abordagem recomendada

- **SPA estática**, gerada com Vite (build vira arquivos `dist/` em HTML, CSS e JS).
- **Hospedagem:** Nginx ou Caddy na VPS, em outro domínio ou subdomínio da API. Ex.: `casa.seudominio.com.br` (front) e `api.seudominio.com.br` (API).
- **Sem Node em produção no front:** Node só serve para build. O servidor web entrega os arquivos estáticos.

## Integração com a API

- A API já aceita CORS por lista: adicione a origem do front em `CORS_ORIGINS` no `.env` da API. Ex.: `https://casa.seudominio.com.br`.
- Login em `POST /api/v1/auth/login` devolve `{ token }`. O front envia `Authorization: Bearer <token>` em todas as chamadas.
- Guarde o token em `localStorage` (uso pessoal, poucos usuários). Logout chama `POST /api/v1/auth/logout` e apaga o token.

## Desenvolvimento

Depois de criado o projeto, o fluxo previsto é:

```
npm install
npm run dev      # Vite, normalmente em http://localhost:5173
```

Com `CORS_ORIGINS=http://localhost:5173` no `.env` da API (já está assim no exemplo), o front em dev conversa com a API local.

## Pendências

- Escolher o framework (React, Vue ou JavaScript puro).
- Definir a URL da API no front (variável `VITE_API_URL`).
