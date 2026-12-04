# Pichu Awards — Bolão entre amigos

Aplicação full-stack de bolão construída com [TanStack Start](https://tanstack.com/start) (React 19, JavaScript), rodando em **Node.js** com **SQLite** local. Não há dependência de serviços externos: banco, autenticação e upload de imagens rodam no próprio servidor.

## Requisitos

- **Node.js 22.12+** (recomendado 24 ou 26 LTS)
- npm

## Como rodar

```bash
npm install
npm run dev          # http://localhost:3000
```

Build de produção:

```bash
npm run build        # gera .output/
npm start            # node .output/server/index.mjs
```

`PORT` (padrão `3000`) controla a porta do servidor de produção.

## Deploy com Docker / Dokploy

O projeto inclui `Dockerfile` (build multi-stage) e `docker-compose.yml` prontos para o Dokploy.

```bash
docker compose up -d --build   # sobe em http://localhost:${PORT:-3000}
```

- A app escuta sempre na porta **3000** dentro do container; a porta pública vem de `PORT` (`${PORT:-3000}`), injetada pelo Dokploy ou pelo `.env`.
- O volume nomeado `pichu_data` guarda o banco (`/data/pichu-awards.sqlite`) e os uploads (`/data/uploads`). **Sem volume, os dados somem a cada redeploy.**
- Rode **1 réplica**: SQLite é single-writer e os uploads ficam no disco local.
- No Dokploy, configure o domínio com **HTTPS**: em produção o cookie de sessão é `Secure`.
- O primeiro acesso deve ser em `/register` — o primeiro usuário vira administrador.
- Para trocar os caminhos, sobrescreva `DB_PATH`/`UPLOAD_DIR` no compose ou na UI do Dokploy (mantenha dentro do volume, ex.: `/data/...`).

## Banco de dados

O banco fica em `data/pichu-awards.sqlite` e é criado automaticamente no primeiro acesso (schema `CREATE TABLE IF NOT EXISTS`, WAL e chaves estrangeiras ativas).

- Para apontar para outro arquivo, defina `DB_PATH`.
- **Backup:** copie `data/pichu-awards.sqlite` com o servidor parado (ou após um checkpoint do WAL).
- Para começar do zero, pare o servidor e apague os arquivos `data/pichu-awards.sqlite*`.

Tabelas: `users`, `sessions`, `editions`, `categories`, `nominees`, `participants`, `predictions`, `audit_logs`, `archive_sessions`, `archive_standings`.

## Autenticação

- Login por **e-mail e senha**, com sessão em cookie `HttpOnly`.
- O **primeiro usuário cadastrado vira administrador**. Todos os seguintes são participantes.
- Para recomeçar o cadastro do administrador, apague o banco (veja acima).

Não há login social, MFA ou recuperação de senha por e-mail.

## Uploads

As imagens enviadas (avatar e indicados) vão para `data/uploads/` e são servidas em `/uploads/<arquivo>`. Para usar outro diretório, defina `UPLOAD_DIR`. Limite: 5 MB por imagem.

## Estrutura

- `src/routes/` — páginas (file-based routing) e rotas de servidor.
- `src/routes/_authed/` — páginas que exigem login.
- `src/routes/api/uploads.js` — recebe imagens (requer login).
- `src/routes/uploads.$file.js` — serve as imagens.
- `src/lib/db.server.js` — conexão SQLite e adaptador de entidades.
- `src/lib/auth.server.js` / `auth-fns.js` — sessão e login/cadastro/logout.
- `src/lib/auth-middleware.js` — `requireUser` para server functions e rotas.
- `src/lib/server-fns.js`, `admin-fns.js`, `archive-fns.js` — regras de negócio.
- `src/lib/scoring.js` — cálculo do ranking.

## Scripts

| Script | O que faz |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção em `.output/` |
| `npm start` | inicia o build de produção |
| `npm run lint` | ESLint |

## Observações

- O app usa SSR apenas em páginas públicas; páginas com sessão usam `ssr: false`, então dados pessoais não entram no HTML cacheável.
- O SQLite é single-writer; para um bolão entre amigos isso é mais que suficiente.
- `data/`, `.output/`, `dist/` e `.tanstack/` não devem ser versionados.
