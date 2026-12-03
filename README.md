# Agricom Produtos Agrícolas LTDA — Aplicação Web Institucional & Painel Admin
---

## Arquitetura do Projeto

```text
AgricomWebsite/
├── package.json              # Scripts de raiz (install:all, dev, build, start, backup)
├── ecosystem.config.cjs      # Configuração pronta para PM2 em produção
├── scripts/
│   ├── dev.mjs               # Executa backend e frontend em paralelo no desenvolvimento
│   └── backup.mjs            # Gera cópia consistente a quente do SQLite em backups/
├── backend/
│   ├── .env.example          # Modelo de variáveis de ambiente do servidor
│   ├── data/                 # Banco SQLite persistente (agricom.sqlite)
│   ├── uploads/              # Imagens enviadas pelo painel admin (suppliers / popups)
│   └── src/
│       ├── server.ts         # Express com Helmet, Compressão, CORS, Cookies, API e SPA
│       ├── db/               # Schema SQLite (node:sqlite), migrações e seed inicial
│       ├── middleware/       # Auth (HttpOnly), CSRF Same-Origin, rate limit e Multer v2
│       ├── routes/           # /api/auth, /api (público) e /api/admin (protegido)
│       ├── services/         # Open-Meteo (26 cidades), cotações (6 praças × 20 culturas) e settings
│       └── utils/            # Sanitização e geração de links wa.me com DDI 55
└── frontend/
    ├── public/               # Favicon e logo oficial da Agricom
    ├── vite.config.ts        # Proxy /api e /uploads -> http://localhost:3001 (dev)
    └── src/
        ├── pages/            # HomePage (site público) e AdminPage (/admin lazy-loaded)
        ├── components/       # Navbar, FloatingWhatsApp, PromoPopupModal e seções
        └── lib/              # Cliente HTTP (credentials: include) e formatadores
```

---

## Segurança Backend-First

- **Nenhuma senha, hash ou segredo** é exposto no frontend.
- Senha administrativa verificada exclusivamente no servidor com **`bcryptjs`** (salt automático, custo 12) e proteção contra timing leak na comparação.
- Sessão autenticada armazenada em banco (`admin_sessions` com HMAC-SHA256) e entregue em cookie **`HttpOnly`**, **`SameSite=Lax`** e **`Secure`** em produção (`NODE_ENV=production`).
- Bloqueio automático caso `NODE_ENV=production` tente subir sem um `SESSION_SECRET` forte.
- Proteção contra CSRF (`verifySameOrigin` em rotas de escrita) e contra força bruta (`rateLimit` no `/api/auth/login` e `/api/contact`).
- Uploads isolados por cabeçalhos `sandbox` + `X-Content-Type-Options: nosniff` e validação de URLs (`http://`/`https://`).
- Troca de senha disponível diretamente no Painel Admin (`/admin` → aba **Personalização** → **Segurança da Conta**).

---

## Como Rodar Localmente (Desenvolvimento)

1. **Instalar dependências (se necessário):**
   ```bash
   npm run install:all
   ```
2. **Iniciar backend + frontend juntos:**
   ```bash
   npm run dev
   ```
   - Site público: `http://localhost:5173`
   - Painel administrativo (rota oculta): `http://localhost:5173/admin`

---

## Hospedagem em Domínio Próprio (Produção em VPS)

1. **Requisitos no servidor (Ubuntu/Debian):**
   - **Node.js 24 ou 26** (necessário para `node:sqlite`)
   - **Nginx** (proxy reverso) + **Certbot** (HTTPS Let's Encrypt) + **PM2** (`npm i -g pm2`)
2. **Build no servidor:**
   ```bash
   npm run install:all
   npm run build
   ```
   Em produção, o próprio backend (`backend/dist/server.js`) serve automaticamente a API (`/api/*`), os uploads (`/uploads/*`) e o frontend compilado (`frontend/dist/*`) na porta `3001`.
3. **Configurar `backend/.env` em produção:**
   ```env
   PORT=3001
   NODE_ENV=production
   FRONTEND_ORIGIN=https://seudominio.com.br,https://www.seudominio.com.br
   SESSION_SECRET=<gere com: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">
   ```
4. **Subir com PM2 e configurar Nginx com HTTPS** (redirecionando o domínio para `http://127.0.0.1:3001`).
5. **Backup rápido do banco:**
   ```bash
   npm run backup
   ```
   Gera um snapshot consistente em `backups/agricom-YYYY-MM-DD_HH-mm-ss.sqlite`. Copie também `backend/uploads/` nos backups.
