# BabyClothes — Plan 0: Monorepo & Infrastructure Setup

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create the full monorepo skeleton with yarn workspaces, scaffolded apps, proto contracts, Docker Compose, and CSS tokens — ready for each subsystem plan to build on top of.

**Architecture:** Yarn workspaces at the root manages `apps/web`, `apps/agents`, and `packages/ui`. Elixir (`apps/api`) lives outside yarn but is orchestrated by Docker Compose. All four services share the `proto/` directory via Docker volume mounts.

**Tech Stack:** Node 22, Yarn 4, SvelteKit 2 + Svelte 5, Elixir 1.17 + OTP 27, TypeScript 5, Docker Compose v2, protobuf3.

**Spec:** `docs/superpowers/specs/2026-06-10-babyclothes-mvp-design.md`

---

## File Map

```
babyclothes/
├── package.json                         # root yarn workspaces
├── .yarnrc.yml
├── .gitignore
├── .nvmrc
├── .env.example
├── docker-compose.yml
├── proto/
│   └── agent.proto
├── docker/
│   ├── web.Dockerfile
│   ├── api.Dockerfile
│   └── agents.Dockerfile
├── packages/
│   └── ui/
│       ├── package.json
│       ├── svelte.config.js
│       ├── vite.config.ts
│       ├── tsconfig.json
│       ├── .storybook/
│       │   └── main.ts
│       └── src/
│           └── lib/
│               ├── index.ts
│               └── tokens/
│                   └── tokens.css
├── apps/
│   ├── web/
│   │   ├── package.json
│   │   ├── svelte.config.js
│   │   ├── vite.config.ts
│   │   ├── tsconfig.json
│   │   ├── postcss.config.js
│   │   └── src/
│   │       ├── app.html
│   │       ├── app.postcss
│   │       └── routes/
│   │           ├── +layout.svelte
│   │           └── +page.svelte
│   ├── agents/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── src/
│   │       └── index.ts
│   └── api/
│       ├── mix.exs
│       ├── .formatter.exs
│       ├── config/
│       │   ├── config.exs
│       │   ├── dev.exs
│       │   └── runtime.exs
│       └── lib/
│           └── api/
│               ├── application.ex
│               └── router.ex
```

---

## Task 1: Initialize Git Repository

**Files:**
- Create: `babyclothes/.gitignore`
- Create: `babyclothes/.nvmrc`

- [ ] **Step 1: Create the project directory and git init**

```bash
cd /Users/lucasmansoldo/Projects
mkdir babyclothes
cd babyclothes
git init
```

Expected output: `Initialized empty Git repository in .../babyclothes/.git/`

- [ ] **Step 2: Create `.nvmrc`**

```
22
```

Save to `babyclothes/.nvmrc`.

- [ ] **Step 3: Create `.gitignore`**

```gitignore
# Node
node_modules/
.yarn/cache
.yarn/unplugged
.yarn/build-state.yml
.yarn/install-state.gz
dist/
.svelte-kit/
build/

# Elixir
_build/
deps/
*.ez
erl_crash.dump
.elixir_ls/

# Env
.env
.env.*
!.env.example

# Storybook
storybook-static/

# OS
.DS_Store
*.swp

# Docker
docker-compose.override.yml
```

- [ ] **Step 4: Commit**

```bash
git add .gitignore .nvmrc
git commit -m "chore: init repo"
```

---

## Task 2: Yarn Workspaces Root

**Files:**
- Create: `babyclothes/package.json`
- Create: `babyclothes/.yarnrc.yml`

- [ ] **Step 1: Write root `package.json`**

```json
{
  "name": "babyclothes",
  "private": true,
  "workspaces": [
    "apps/web",
    "apps/agents",
    "packages/ui"
  ],
  "packageManager": "yarn@4.5.1",
  "scripts": {
    "dev:web":    "yarn workspace @babyclothes/web dev",
    "dev:agents": "yarn workspace @babyclothes/agents dev",
    "build":      "yarn workspaces foreach --all run build",
    "test":       "yarn workspaces foreach --all run test"
  }
}
```

- [ ] **Step 2: Write `.yarnrc.yml`**

```yaml
nodeLinker: node-modules
```

- [ ] **Step 3: Enable Yarn 4**

```bash
corepack enable
corepack prepare yarn@4.5.1 --activate
```

Expected: no errors.

- [ ] **Step 4: Create workspace directories**

```bash
mkdir -p apps/web apps/agents apps/api packages/ui proto docker
```

- [ ] **Step 5: Commit**

```bash
git add package.json .yarnrc.yml
git commit -m "chore: yarn workspaces root"
```

---

## Task 3: Proto Contract

**Files:**
- Create: `proto/agent.proto`

- [ ] **Step 1: Write `proto/agent.proto`**

```protobuf
syntax = "proto3";

package agent;

service AgentService {
  rpc Chat(ChatRequest) returns (stream ChatChunk);
  rpc PredictGrowth(GrowthRequest) returns (GrowthPrediction);
}

// ── Chat ──────────────────────────────────────────

message ChatRequest {
  string       user_id  = 1;
  string       child_id = 2;
  string       message  = 3;
  ChildContext context  = 4;
}

message ChildContext {
  string               name             = 1;
  string               birth_date       = 2;
  string               current_size     = 3;
  Measurement          last_measurement = 4;
  repeated Measurement history          = 5;
}

message ChatChunk {
  string type    = 1; // "text" | "component"
  string content = 2; // text string OR JSON { "component": "...", "props": {...} }
  // stream ends by EOF — no "done" chunk
}

// ── Growth ────────────────────────────────────────

message Measurement {
  string recorded_at   = 1; // ISO 8601
  int32  weight_g      = 2;
  int32  height_cm     = 3;
  string clothing_size = 4;
}

message GrowthRequest {
  string               user_id      = 1;
  string               child_id     = 2;
  int32                birth_weight = 3;
  int32                birth_height = 4;
  repeated Measurement measurements = 5;
}

message GrowthPrediction {
  string next_size  = 1;
  int32  days_until = 2;
}
```

- [ ] **Step 2: Verify protobuf syntax (requires `protoc` installed)**

```bash
protoc --proto_path=proto proto/agent.proto --descriptor_set_out=/dev/null
```

Expected: no output (success). If `protoc` is not installed: `brew install protobuf`.

- [ ] **Step 3: Commit**

```bash
git add proto/agent.proto
git commit -m "feat: add gRPC proto contract"
```

---

## Task 4: Environment Variables Template

**Files:**
- Create: `babyclothes/.env.example`

- [ ] **Step 1: Write `.env.example`**

```bash
# PostgreSQL
DATABASE_URL=postgres://babyclothes:babyclothes@localhost:5432/babyclothes_dev

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# JWT
JWT_SECRET=change-me-in-production-min-32-chars

# Internal service auth
INTERNAL_API_KEY=change-me-shared-secret

# gRPC
GRPC_AGENT_URL=localhost:50051

# S3 / Cloudflare R2
S3_BUCKET=babyclothes-dev
S3_REGION=auto
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key
S3_ENDPOINT_URL=https://<account>.r2.cloudflarestorage.com

# Anthropic (LLM)
ANTHROPIC_API_KEY=your-anthropic-key

# Internal API URL (used by agents service)
INTERNAL_API_URL=http://localhost:4000

# SvelteKit public vars
PUBLIC_API_URL=http://localhost:4000
```

- [ ] **Step 2: Commit**

```bash
git add .env.example
git commit -m "chore: add env template"
```

---

## Task 5: Docker Compose + Dockerfiles

**Files:**
- Create: `docker-compose.yml`
- Create: `docker/web.Dockerfile`
- Create: `docker/api.Dockerfile`
- Create: `docker/agents.Dockerfile`

- [ ] **Step 1: Write `docker-compose.yml`**

```yaml
name: babyclothes

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: babyclothes
      POSTGRES_PASSWORD: babyclothes
      POSTGRES_DB: babyclothes_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U babyclothes"]
      interval: 5s
      timeout: 5s
      retries: 5

  api:
    build:
      context: .
      dockerfile: docker/api.Dockerfile
    ports:
      - "4000:4000"
    env_file: .env
    environment:
      DATABASE_URL: postgres://babyclothes:babyclothes@postgres:5432/babyclothes_dev
      GRPC_AGENT_URL: agents:50051
      MIX_ENV: dev
    depends_on:
      postgres:
        condition: service_healthy
    volumes:
      - ./apps/api:/app
      - ./proto:/proto

  agents:
    build:
      context: .
      dockerfile: docker/agents.Dockerfile
    ports:
      - "50051:50051"
    env_file: .env
    environment:
      INTERNAL_API_URL: http://api:4000
    volumes:
      - ./apps/agents:/app
      - ./proto:/proto
    depends_on:
      - api

  web:
    build:
      context: .
      dockerfile: docker/web.Dockerfile
    ports:
      - "5173:5173"
    env_file: .env
    environment:
      PUBLIC_API_URL: http://localhost:4000
    volumes:
      - ./apps/web:/app
      - ./packages:/packages
    depends_on:
      - api

volumes:
  postgres_data:
```

- [ ] **Step 2: Write `docker/web.Dockerfile`**

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY apps/web/package.json ./
COPY package.json /root-package.json
COPY packages/ui/package.json /packages/ui/package.json
RUN corepack enable && yarn install
COPY apps/web .
COPY packages/ui /packages/ui
EXPOSE 5173
CMD ["yarn", "dev", "--host"]
```

- [ ] **Step 3: Write `docker/agents.Dockerfile`**

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY apps/agents/package.json ./
RUN corepack enable && yarn install
COPY apps/agents .
COPY proto /proto
EXPOSE 50051
CMD ["yarn", "dev"]
```

- [ ] **Step 4: Write `docker/api.Dockerfile`**

```dockerfile
FROM elixir:1.17-alpine
RUN apk add --no-cache build-base git postgresql-client protobuf-dev
WORKDIR /app
COPY apps/api/mix.exs apps/api/mix.lock* ./
RUN mix local.hex --force && mix local.rebar --force
RUN mix deps.get
COPY apps/api .
COPY proto /proto
EXPOSE 4000
CMD ["mix", "run", "--no-halt"]
```

- [ ] **Step 5: Verify docker-compose config is valid**

```bash
docker compose config --quiet
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add docker-compose.yml docker/
git commit -m "chore: add Docker Compose and Dockerfiles"
```

---

## Task 6: Scaffold `packages/ui`

**Files:**
- Create: `packages/ui/package.json`
- Create: `packages/ui/svelte.config.js`
- Create: `packages/ui/vite.config.ts`
- Create: `packages/ui/tsconfig.json`
- Create: `packages/ui/src/lib/index.ts`
- Create: `packages/ui/src/lib/tokens/tokens.css`
- Create: `packages/ui/.storybook/main.ts`

- [ ] **Step 1: Write `packages/ui/package.json`**

```json
{
  "name": "@babyclothes/ui",
  "version": "0.0.1",
  "private": false,
  "type": "module",
  "scripts": {
    "build":           "svelte-package -i src/lib",
    "dev":             "vite build --watch",
    "check":           "svelte-check --tsconfig ./tsconfig.json",
    "test":            "vitest run",
    "test:watch":      "vitest",
    "storybook":       "storybook dev -p 6006",
    "build-storybook": "storybook build"
  },
  "peerDependencies": {
    "svelte": "^5.0.0"
  },
  "devDependencies": {
    "@storybook/svelte":       "^8.3.0",
    "@storybook/svelte-vite":  "^8.3.0",
    "@sveltejs/package":       "^2.3.0",
    "@sveltejs/vite-plugin-svelte": "^4.0.0",
    "@testing-library/svelte": "^5.2.0",
    "autoprefixer":            "^10.4.0",
    "postcss":                 "^8.4.0",
    "storybook":               "^8.3.0",
    "svelte":                  "^5.0.0",
    "svelte-check":            "^4.0.0",
    "typescript":              "^5.5.0",
    "vite":                    "^5.4.0",
    "vitest":                  "^2.1.0"
  },
  "exports": {
    ".": {
      "types":  "./dist/index.d.ts",
      "svelte": "./dist/index.js"
    },
    "./tokens.css": "./src/lib/tokens/tokens.css"
  },
  "svelte": "./dist/index.js",
  "types":  "./dist/index.d.ts",
  "files":  ["dist", "src/lib/tokens"]
}
```

- [ ] **Step 2: Write `packages/ui/svelte.config.js`**

```js
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'

/** @type {import('@sveltejs/package').PackageConfig} */
export default {
  preprocess: vitePreprocess(),
}
```

- [ ] **Step 3: Write `packages/ui/vite.config.ts`**

```ts
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

export default defineConfig({
  plugins: [svelte()],
})
```

- [ ] **Step 4: Write `packages/ui/tsconfig.json`**

```json
{
  "extends": "./.svelte-kit/tsconfig.json",
  "compilerOptions": {
    "strict": true,
    "moduleResolution": "bundler",
    "target": "ESNext",
    "module": "ESNext",
    "verbatimModuleSyntax": true
  }
}
```

- [ ] **Step 5: Write `packages/ui/src/lib/tokens/tokens.css`**

```css
:root {
  /* ── Surfaces ─────────────────────────────── */
  --color-bg:      #F4F3F0;
  --color-bg-2:    #ECEAE6;
  --color-bg-3:    #E2DFD9;
  --color-white:   #FFFFFF;
  --color-black:   #0A0A0A;
  --color-black-2: #111111;
  --color-black-3: #1C1C1C;

  /* ── Brand ────────────────────────────────── */
  --color-pink:        #FF3CAC;
  --color-pink-light:  #FF6EC7;
  --color-pink-soft:   #FFD6EE;

  /* ── Neutrals ─────────────────────────────── */
  --color-gray:   #888888;
  --color-gray-2: #BCBCBC;

  /* ── Semantic ─────────────────────────────── */
  --color-success: #16A34A;
  --color-error:   #DC2626;
  --color-warning: #B45309;
  --color-info:    #1D4ED8;

  /* ── Typography ───────────────────────────── */
  --font-ui:    'Lato', sans-serif;
  --font-serif: 'Cormorant Garamond', serif;
  --font-body:  Verdana, Geneva, sans-serif;

  /* ── Border radius ────────────────────────── */
  --radius-sm:   6px;
  --radius-md:   10px;
  --radius-lg:   14px;
  --radius-xl:   18px;
  --radius-pill: 100px;

  /* ── Shadows ──────────────────────────────── */
  --shadow-sm: 0 2px 12px rgba(0, 0, 0, 0.06);
  --shadow-md: 0 4px 24px rgba(0, 0, 0, 0.10);
  --shadow-lg: 0 12px 40px rgba(0, 0, 0, 0.12);
  --shadow-pk: 0 4px 16px rgba(255, 60, 172, 0.30);

  /* ── Transitions ──────────────────────────── */
  --transition-fast: 0.15s ease;
  --transition-base: 0.20s ease;
}
```

- [ ] **Step 6: Write `packages/ui/src/lib/index.ts`** (barrel — vazio por enquanto, será preenchido no Plan 1)

```ts
// Components and registry will be exported here in Plan 1
export {}
```

- [ ] **Step 7: Write `packages/ui/.storybook/main.ts`**

```ts
import type { StorybookConfig } from '@storybook/svelte-vite'

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(js|ts|svelte)'],
  addons: ['@storybook/addon-essentials'],
  framework: {
    name: '@storybook/svelte-vite',
    options: {},
  },
}
export default config
```

- [ ] **Step 8: Commit**

```bash
git add packages/
git commit -m "chore: scaffold packages/ui"
```

---

## Task 7: Scaffold `apps/web`

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/svelte.config.js`
- Create: `apps/web/vite.config.ts`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/postcss.config.js`
- Create: `apps/web/src/app.html`
- Create: `apps/web/src/app.postcss`
- Create: `apps/web/src/routes/+layout.svelte`
- Create: `apps/web/src/routes/+page.svelte`

- [ ] **Step 1: Write `apps/web/package.json`**

```json
{
  "name": "@babyclothes/web",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "scripts": {
    "dev":       "vite dev",
    "build":     "vite build",
    "preview":   "vite preview",
    "check":     "svelte-check --tsconfig ./tsconfig.json",
    "test":      "vitest run",
    "test:e2e":  "playwright test"
  },
  "dependencies": {
    "@babyclothes/ui": "workspace:*",
    "@auth/sveltekit": "^1.7.0",
    "zod":             "^3.23.0"
  },
  "devDependencies": {
    "@playwright/test":              "^1.47.0",
    "@sveltejs/adapter-auto":        "^3.3.0",
    "@sveltejs/kit":                 "^2.7.0",
    "@sveltejs/vite-plugin-svelte":  "^4.0.0",
    "autoprefixer":                  "^10.4.0",
    "postcss":                       "^8.4.0",
    "svelte":                        "^5.0.0",
    "svelte-check":                  "^4.0.0",
    "typescript":                    "^5.5.0",
    "vite":                          "^5.4.0",
    "vitest":                        "^2.1.0"
  }
}
```

- [ ] **Step 2: Write `apps/web/svelte.config.js`**

```js
import adapter from '@sveltejs/adapter-auto'
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'

/** @type {import('@sveltejs/kit').Config} */
export default {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter(),
    alias: {
      $lib: './src/lib',
    },
  },
}
```

- [ ] **Step 3: Write `apps/web/vite.config.ts`**

```ts
import { sveltekit } from '@sveltejs/kit/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [sveltekit()],
  server: {
    host: true,
    port: 5173,
  },
})
```

- [ ] **Step 4: Write `apps/web/tsconfig.json`**

```json
{
  "extends": "./.svelte-kit/tsconfig.json",
  "compilerOptions": {
    "strict": true,
    "moduleResolution": "bundler",
    "verbatimModuleSyntax": true
  }
}
```

- [ ] **Step 5: Write `apps/web/postcss.config.js`**

```js
export default {
  plugins: {
    autoprefixer: {},
  },
}
```

- [ ] **Step 6: Write `apps/web/src/app.html`**

```html
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <link rel="icon" href="%sveltekit.assets%/favicon.png" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous">
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,300;1,400;1,600&family=Lato:wght@300;400;700;900&display=swap" rel="stylesheet">
    %sveltekit.head%
  </head>
  <body data-sveltekit-preload-data="hover">
    <div style="display: contents">%sveltekit.body%</div>
  </body>
</html>
```

- [ ] **Step 7: Write `apps/web/src/app.postcss`**

```css
@import '@babyclothes/ui/tokens.css';

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  scroll-behavior: smooth;
}

body {
  background: var(--color-bg);
  color: var(--color-black);
  font-family: var(--font-body);
  font-size: 14px;
  line-height: 1.6;
}
```

- [ ] **Step 8: Write `apps/web/src/routes/+layout.svelte`**

```svelte
<script>
  import '../app.postcss'
  let { children } = $props()
</script>

{@render children()}
```

- [ ] **Step 9: Write `apps/web/src/routes/+page.svelte`**

```svelte
<h1>BabyClothes</h1>
```

- [ ] **Step 10: Commit**

```bash
git add apps/web/
git commit -m "chore: scaffold apps/web (SvelteKit)"
```

---

## Task 8: Scaffold `apps/agents`

**Files:**
- Create: `apps/agents/package.json`
- Create: `apps/agents/tsconfig.json`
- Create: `apps/agents/src/index.ts`

- [ ] **Step 1: Write `apps/agents/package.json`**

```json
{
  "name": "@babyclothes/agents",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "scripts": {
    "dev":   "tsx watch src/index.ts",
    "build": "tsc --outDir dist",
    "start": "node dist/index.js",
    "test":  "vitest run"
  },
  "dependencies": {
    "@anthropic-ai/sdk":   "^0.30.0",
    "@grpc/grpc-js":       "^1.11.0",
    "@grpc/proto-loader":  "^0.7.0",
    "@langchain/anthropic":"^0.3.0",
    "@langchain/langgraph":"^0.2.0"
  },
  "devDependencies": {
    "tsx":        "^4.19.0",
    "typescript": "^5.5.0",
    "vitest":     "^2.1.0"
  }
}
```

- [ ] **Step 2: Write `apps/agents/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target":            "ES2022",
    "module":            "ESNext",
    "moduleResolution":  "bundler",
    "strict":            true,
    "outDir":            "./dist",
    "rootDir":           "./src",
    "verbatimModuleSyntax": true,
    "esModuleInterop":   true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: Write `apps/agents/src/index.ts`** (stub — gRPC server vazio)

```ts
import * as grpc from '@grpc/grpc-js'
import * as protoLoader from '@grpc/proto-loader'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROTO_PATH = path.resolve(__dirname, '../../../proto/agent.proto')

const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
})

const proto = grpc.loadPackageDefinition(packageDef) as any
const AgentService = proto.agent.AgentService

const server = new grpc.Server()

server.addService(AgentService.service, {
  Chat: (call: grpc.ServerWritableStream<any, any>) => {
    call.write({ type: 'text', content: 'stub response' })
    call.end()
  },
  PredictGrowth: (
    call: grpc.ServerUnaryCall<any, any>,
    callback: grpc.sendUnaryData<any>,
  ) => {
    callback(null, { next_size: 'M', days_until: 30 })
  },
})

const port = process.env.GRPC_PORT ?? '50051'
server.bindAsync(`0.0.0.0:${port}`, grpc.ServerCredentials.createInsecure(), (err) => {
  if (err) {
    console.error('Failed to bind gRPC server:', err)
    process.exit(1)
  }
  console.log(`gRPC server listening on port ${port}`)
})
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd apps/agents
yarn tsc --noEmit
```

Expected: no errors.

- [ ] **Step 5: Commit**

```bash
cd ../..
git add apps/agents/
git commit -m "chore: scaffold apps/agents (gRPC stub)"
```

---

## Task 9: Scaffold `apps/api` (Elixir)

**Files:**
- Create: `apps/api/mix.exs`
- Create: `apps/api/.formatter.exs`
- Create: `apps/api/config/config.exs`
- Create: `apps/api/config/dev.exs`
- Create: `apps/api/config/runtime.exs`
- Create: `apps/api/lib/api/application.ex`
- Create: `apps/api/lib/api/router.ex`

- [ ] **Step 1: Verify Elixir is installed**

```bash
elixir --version
```

Expected: `Elixir 1.17.x` (or newer). If not installed: `brew install elixir`.

- [ ] **Step 2: Write `apps/api/mix.exs`**

```elixir
defmodule Api.MixProject do
  use Mix.Project

  def project do
    [
      app: :api,
      version: "0.1.0",
      elixir: "~> 1.17",
      elixirc_paths: elixirc_paths(Mix.env()),
      start_permanent: Mix.env() == :prod,
      deps: deps()
    ]
  end

  def application do
    [
      extra_applications: [:logger],
      mod: {Api.Application, []}
    ]
  end

  defp elixirc_paths(:test), do: ["lib", "test/support"]
  defp elixirc_paths(_), do: ["lib"]

  defp deps do
    [
      {:plug,       "~> 1.16"},
      {:bandit,     "~> 1.5"},
      {:ecto_sql,   "~> 3.12"},
      {:postgrex,   "~> 0.19"},
      {:jason,      "~> 1.4"},
      {:oban,       "~> 2.18"},
      {:grpc,       "~> 0.8"},
      {:protobuf,   "~> 0.13"},
      {:jose,       "~> 1.11"},
      {:finch,      "~> 0.19"},
      {:ex_aws,     "~> 2.5"},
      {:ex_aws_s3,  "~> 2.5"},
      {:sweet_xml,  "~> 0.7"},
      {:hackney,    "~> 1.20"},
      # dev/test only
      {:credo,      "~> 1.7", only: [:dev, :test], runtime: false},
      {:ex_machina, "~> 2.8", only: :test}
    ]
  end
end
```

- [ ] **Step 3: Write `apps/api/.formatter.exs`**

```elixir
[
  inputs: ["{mix,.formatter}.exs", "{config,lib,test}/**/*.{ex,exs}"],
  line_length: 100
]
```

- [ ] **Step 4: Write `apps/api/config/config.exs`**

```elixir
import Config

config :api, Api.Repo,
  database: "babyclothes_dev",
  username: "babyclothes",
  password: "babyclothes",
  hostname: "localhost",
  pool_size: 10

config :api, Oban,
  repo: Api.Repo,
  plugins: [Oban.Plugins.Pruner],
  queues: [default: 10, growth: 5]

import_config "#{config_env()}.exs"
```

- [ ] **Step 5: Write `apps/api/config/dev.exs`**

```elixir
import Config

config :api, Api.Repo,
  show_sensitive_data_on_connection_error: true,
  pool_size: 10

config :logger, :console,
  format: "[$level] $message\n"
```

- [ ] **Step 6: Write `apps/api/config/runtime.exs`**

```elixir
import Config

if config_env() == :prod do
  config :api, Api.Repo,
    url: System.fetch_env!("DATABASE_URL"),
    pool_size: String.to_integer(System.get_env("POOL_SIZE", "10"))
end

config :api,
  jwt_secret: System.get_env("JWT_SECRET", "dev-secret-change-in-prod"),
  grpc_agent_url: System.get_env("GRPC_AGENT_URL", "localhost:50051"),
  internal_api_key: System.get_env("INTERNAL_API_KEY", "dev-internal-key")
```

- [ ] **Step 7: Write `apps/api/lib/api/application.ex`**

```elixir
defmodule Api.Application do
  use Application

  @impl true
  def start(_type, _args) do
    port = String.to_integer(System.get_env("PORT", "4000"))

    children = [
      Api.Repo,
      {Bandit, plug: Api.Router, port: port}
    ]

    opts = [strategy: :one_for_one, name: Api.Supervisor]
    Supervisor.start_link(children, opts)
  end
end
```

- [ ] **Step 8: Write `apps/api/lib/api/router.ex`** (stub)

```elixir
defmodule Api.Router do
  use Plug.Router

  plug Plug.Logger
  plug Plug.Parsers,
    parsers: [:json],
    pass: ["application/json"],
    json_decoder: Jason

  plug :match
  plug :dispatch

  get "/health" do
    send_resp(conn, 200, Jason.encode!(%{status: "ok"}))
  end

  match _ do
    send_resp(conn, 404, Jason.encode!(%{error: "not found"}))
  end
end
```

- [ ] **Step 9: Create `apps/api/lib/api/repo.ex`**

```elixir
defmodule Api.Repo do
  use Ecto.Repo,
    otp_app: :api,
    adapter: Ecto.Adapters.Postgres
end
```

- [ ] **Step 10: Install deps and verify compilation**

```bash
cd apps/api
mix local.hex --force && mix local.rebar --force
mix deps.get
mix compile
```

Expected: `Generated api app` — no errors.

- [ ] **Step 11: Commit**

```bash
cd ../..
git add apps/api/
git commit -m "chore: scaffold apps/api (Elixir stub)"
```

---

## Task 10: Install All Dependencies & Smoke Test

- [ ] **Step 1: Install JS/TS deps from root**

```bash
yarn install
```

Expected: packages installed for `apps/web`, `apps/agents`, `packages/ui`. No errors.

- [ ] **Step 2: Verify workspaces are linked**

```bash
yarn workspaces list
```

Expected output:
```
YN0000: .: babyclothes
YN0000: apps/agents: @babyclothes/agents
YN0000: apps/web: @babyclothes/web
YN0000: packages/ui: @babyclothes/ui
```

- [ ] **Step 3: Verify `@babyclothes/ui` is importable from `apps/web`**

```bash
ls apps/web/node_modules/@babyclothes/ui
```

Expected: symlink to `packages/ui` exists.

- [ ] **Step 4: Copy `.env.example` to `.env` with local values**

```bash
cp .env.example .env
```

No changes needed for local dev (defaults point to localhost).

- [ ] **Step 5: Start PostgreSQL via Docker Compose**

```bash
docker compose up postgres -d
```

Expected: container starts, health check passes within 15s.

- [ ] **Step 6: Create and migrate the Elixir DB**

```bash
cd apps/api
mix ecto.create
```

Expected: `The database for Api.Repo has been created`.

- [ ] **Step 7: Start agents stub**

```bash
cd ../agents
yarn dev
```

Expected: `gRPC server listening on port 50051`

- [ ] **Step 8: Start Elixir API**

```bash
cd ../api
mix run --no-halt
```

Expected: `Running Api.Router with Bandit 1.x at 0.0.0.0:4000`

- [ ] **Step 9: Verify health endpoint**

```bash
curl http://localhost:4000/health
```

Expected: `{"status":"ok"}`

- [ ] **Step 10: Start web dev server**

```bash
cd ../web
yarn dev
```

Expected: `Local: http://localhost:5173/` — page loads with "BabyClothes" heading.

- [ ] **Step 11: Final commit**

```bash
cd ../..
git add yarn.lock
git commit -m "chore: install all deps — monorepo scaffold complete"
```

---

## Checklist de Cobertura da Spec

- [x] Monorepo structure (Section 2)
- [x] Yarn workspaces for JS apps
- [x] Proto contract `agent.proto` (Section 5)
- [x] Docker Compose with all services (Section 10)
- [x] Environment variables template (Section 10)
- [x] CSS tokens (Section 12.1)
- [x] `packages/ui` scaffold with Storybook config
- [x] `apps/web` scaffold (SvelteKit 2 + Svelte 5)
- [x] `apps/agents` scaffold (gRPC stub)
- [x] `apps/api` scaffold (Elixir Plug + Bandit + Ecto)
- [ ] DB migrations → **Plan 2**
- [ ] SDK components → **Plan 1**
- [ ] API endpoints → **Plan 2**
- [ ] Agent graphs → **Plan 3**
- [ ] SvelteKit routes + DDD → **Plan 4**
