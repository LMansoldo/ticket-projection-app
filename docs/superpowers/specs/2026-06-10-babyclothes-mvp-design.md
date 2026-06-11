# BabyClothes MVP — Design Spec
**Date:** 2026-06-10

---

## 1. Visão Geral

Marketplace C2C de roupas de bebê, onde o mesmo usuário pode ser vendedor e comprador simultaneamente. Um agente de IA reativo e proativo auxilia na descoberta de peças e na previsão de necessidades de crescimento das crianças.

**Stack:**
- Frontend: SvelteKit 2 + Svelte 5 + TypeScript + PostCSS
- Backend: Elixir (Plug + Bandit + Ecto)
- Banco de dados: PostgreSQL
- Agente IA: LangGraph + TypeScript (microserviço gRPC)
- SDK: `@babyclothes/ui` — Svelte 5 component library (npm publicável)

---

## 2. Estrutura do Monorepo

```
babyclothes/
├── apps/
│   ├── web/              # SvelteKit + TypeScript + PostCSS
│   ├── api/              # Elixir — Plug + Bandit + Ecto
│   └── agents/           # LangGraph + TypeScript (microserviço gRPC)
├── packages/
│   └── ui/               # Svelte component SDK (npm publicável)
├── proto/                # Definições .proto compartilhadas (gRPC)
├── docker/
│   ├── web.Dockerfile
│   ├── api.Dockerfile
│   └── agents.Dockerfile
├── docker-compose.yml
├── package.json          # Root — yarn workspaces
└── yarn.lock
```

**Yarn workspaces** gerencia `apps/web`, `apps/agents` e `packages/ui`. Elixir fica fora (Mix), orquestrado pelo docker-compose.

---

## 3. Banco de Dados — PostgreSQL

### 3.1 Diagrama ER

```mermaid
erDiagram
    users {
        uuid id PK
        string email UK
        string name
        string avatar_url
        string google_id UK
        timestamp created_at
        timestamp updated_at
    }

    children {
        uuid id PK
        uuid user_id FK
        string name
        date birth_date
        int birth_weight_g
        int birth_height_cm
        timestamp created_at
    }

    child_measurements {
        uuid id PK
        uuid child_id FK
        timestamp recorded_at
        int weight_g
        int height_cm
        string clothing_size
    }

    items {
        uuid id PK
        uuid seller_id FK
        string title
        text description
        string category
        string gender
        string clothing_size
        string condition
        int price_cents
        string status
        timestamp created_at
        timestamp updated_at
    }

    item_photos {
        uuid id PK
        uuid item_id FK
        string url
        int position
        timestamp created_at
    }

    notifications {
        uuid id PK
        uuid user_id FK
        string type
        string title
        string body
        jsonb metadata
        timestamp read_at
        timestamp created_at
    }

    feature_flags {
        string key PK
        boolean enabled
        timestamp updated_at
    }

    users ||--o{ children : "has"
    users ||--o{ items : "sells"
    users ||--o{ notifications : "receives"
    children ||--o{ child_measurements : "has"
    items ||--o{ item_photos : "has"
```

### 3.2 DDL PostgreSQL

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email       TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  avatar_url  TEXT,
  google_id   TEXT NOT NULL UNIQUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Children
CREATE TABLE children (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  birth_date       DATE NOT NULL,
  birth_weight_g   INTEGER NOT NULL,
  birth_height_cm  INTEGER NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_children_user_id ON children(user_id);

-- Child measurements (growth history)
CREATE TABLE child_measurements (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  child_id      UUID NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  recorded_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  weight_g      INTEGER NOT NULL,
  height_cm     INTEGER NOT NULL,
  clothing_size TEXT NOT NULL  -- ex: 'RN', 'P', 'M', 'G', 'GG', '1', '2' ...
);

CREATE INDEX idx_measurements_child_id ON child_measurements(child_id);
CREATE INDEX idx_measurements_recorded_at ON child_measurements(recorded_at);

-- Items
CREATE TYPE item_condition AS ENUM ('new', 'like_new', 'used');
CREATE TYPE item_status    AS ENUM ('active', 'sold', 'paused');
CREATE TYPE item_gender    AS ENUM ('male', 'female', 'unisex');

CREATE TABLE items (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  seller_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT,
  category      TEXT NOT NULL,
  gender        item_gender NOT NULL,
  clothing_size TEXT NOT NULL,
  condition     item_condition NOT NULL,
  price_cents   INTEGER NOT NULL CHECK (price_cents >= 0),
  status        item_status NOT NULL DEFAULT 'active',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_items_seller_id    ON items(seller_id);
CREATE INDEX idx_items_status       ON items(status);
CREATE INDEX idx_items_clothing_size ON items(clothing_size);
CREATE INDEX idx_items_category     ON items(category);
CREATE INDEX idx_items_updated_at   ON items(updated_at DESC);

-- Item photos
CREATE TABLE item_photos (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  item_id    UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  url        TEXT NOT NULL,
  position   SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_item_photos_item_id ON item_photos(item_id);

-- Notifications
CREATE TYPE notification_type AS ENUM ('growth_prediction', 'new_match', 'system');

CREATE TABLE notifications (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       notification_type NOT NULL,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  metadata   JSONB,
  read_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id    ON notifications(user_id);
CREATE INDEX idx_notifications_read_at    ON notifications(read_at) WHERE read_at IS NULL;
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- Feature flags
CREATE TABLE feature_flags (
  key        TEXT PRIMARY KEY,
  enabled    BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO feature_flags (key, enabled) VALUES ('payment_enabled', FALSE);

-- Constraint para tamanhos válidos
ALTER TABLE items ADD CONSTRAINT chk_clothing_size
  CHECK (clothing_size IN ('RN', 'P', 'M', 'G', 'GG', '1', '2', '3', '4', '6', '8'));

ALTER TABLE child_measurements ADD CONSTRAINT chk_measurement_size
  CHECK (clothing_size IN ('RN', 'P', 'M', 'G', 'GG', '1', '2', '3', '4', '6', '8'));
```

---

## 4. Arquitetura e Comunicação

### 4.1 Diagrama de Arquitetura

```mermaid
graph TD
    subgraph "Browser"
        WEB[SvelteKit web]
    end

    subgraph "apps/api — Elixir"
        ROUTER[Plug.Router]
        SSE[SSE Stream]
        GRPC_CLIENT[gRPC Client]
        ECTO[Ecto / Repo]
        OBAN[Oban Worker]
    end

    subgraph "apps/agents — Node/TS"
        GRPC_SERVER[gRPC Server]
        CHAT_GRAPH[chat.graph]
        GROWTH_GRAPH[growth.graph]
    end

    DB[(PostgreSQL)]
    S3[(S3 / R2)]

    WEB -- REST JSON --> ROUTER
    WEB -- SSE subscribe --> SSE
    ROUTER --> ECTO --> DB
    ROUTER --> GRPC_CLIENT
    SSE --> ECTO
    GRPC_CLIENT -- gRPC stream --> GRPC_SERVER
    GRPC_SERVER --> CHAT_GRAPH
    GRPC_SERVER --> GROWTH_GRAPH
    CHAT_GRAPH -- HTTP internal --> ROUTER
    OBAN -- schedule daily --> GRPC_CLIENT
    ROUTER -- upload --> S3
```

### 4.2 Fluxos de Sequência

#### Chat reativo

```mermaid
sequenceDiagram
    participant U as User (web)
    participant API as Elixir API
    participant AG as Agent (gRPC)
    participant DB as PostgreSQL

    U->>API: POST /agent/chat { child_id, message }
    API->>DB: Fetch child + measurements
    DB-->>API: child context
    API->>AG: gRPC Chat(ChatRequest)
    loop stream de tokens
        AG-->>API: ChatChunk { type, content }
        API-->>U: SSE chunk
    end
    U->>U: DynamicRenderer renderiza componente
```

#### Notificação proativa

```mermaid
sequenceDiagram
    participant OB as Oban (daily job)
    participant API as Elixir API
    participant AG as Agent (gRPC)
    participant DB as PostgreSQL
    participant U as User SSE connection

    OB->>DB: Fetch all children + measurements
    loop por criança
        OB->>AG: gRPC PredictGrowth(GrowthRequest)
        AG-->>OB: GrowthPrediction { next_size, days_until }
        alt days_until < 60
            OB->>DB: INSERT notification
            OB->>U: SSE push (via PubSub)
        end
    end
```

#### Upload de peça

```mermaid
sequenceDiagram
    participant U as User (web)
    participant API as Elixir API
    participant S3 as S3/R2
    participant DB as PostgreSQL

    U->>API: POST /items (multipart: data + photos)
    loop por foto
        API->>S3: upload foto
        S3-->>API: url
    end
    API->>DB: INSERT item + item_photos
    DB-->>API: item criado
    API-->>U: 201 { item }
```

---

## 5. Contrato gRPC

```protobuf
syntax = "proto3";

package agent;

service AgentService {
  rpc Chat(ChatRequest) returns (stream ChatChunk);
  rpc PredictGrowth(GrowthRequest) returns (GrowthPrediction);
}

message ChatRequest {
  string       user_id  = 1;
  string       child_id = 2;
  string       message  = 3;
  ChildContext context  = 4; // contexto montado pelo Elixir antes de chamar o agente
}

message ChildContext {
  string              name             = 1;
  string              birth_date       = 2; // ISO 8601 date
  string              current_size     = 3;
  Measurement         last_measurement = 4;
  repeated Measurement history         = 5;
}

message ChatChunk {
  string type    = 1; // "text" | "component"
  string content = 2; // texto puro ou JSON serializado { component, props }
  // stream termina por EOF — sem chunk "done"
}

message Measurement {
  string recorded_at   = 1; // ISO 8601
  int32  weight_g      = 2;
  int32  height_cm     = 3;
  string clothing_size = 4;
}

message GrowthRequest {
  string              user_id      = 1; // necessário para criar notificação
  string              child_id     = 2;
  int32               birth_weight = 3;
  int32               birth_height = 4;
  repeated Measurement measurements = 5;
}

message GrowthPrediction {
  string next_size    = 1;
  int32  days_until   = 2;
}
```

---

## 6. Frontend — `apps/web` (SvelteKit + DDD)

### 6.1 Diagrama de Classes — Camada de Domínio

```mermaid
classDiagram
    class Session {
        +string userId
        +string email
        +string name
        +string avatarUrl
    }

    class Child {
        +string id
        +string userId
        +string name
        +Date birthDate
        +number birthWeightG
        +number birthHeightCm
        +GrowthRecord[] measurements
    }

    class GrowthRecord {
        +string id
        +string childId
        +Date recordedAt
        +number weightG
        +number heightCm
        +ClothingSize size
    }

    class ClothingSize {
        <<value object>>
        +string value
        +validate() boolean
        +next() ClothingSize
    }

    class Item {
        +string id
        +string sellerId
        +string title
        +string description
        +string category
        +Gender gender
        +ClothingSize size
        +Condition condition
        +number priceCents
        +ItemStatus status
        +string[] photoUrls
    }

    class Condition {
        <<value object>>
        +string value  // new | like_new | used
    }

    class Filter {
        <<value object>>
        +ClothingSize? size
        +string? category
        +string? gender
        +Condition? condition
    }

    class Message {
        +string id
        +string role   // user | agent
        +AgentResponse content
        +Date createdAt
    }

    class AgentResponse {
        <<value object>>
        +type: text | component
        +content: string
        +component?: string
        +props?: Record~string, unknown~
    }

    class Notification {
        +string id
        +string userId
        +string type
        +string title
        +string body
        +Record~string, unknown~? metadata
        +Date? readAt
        +isRead() boolean
    }

    Child "1" --> "*" GrowthRecord
    GrowthRecord --> ClothingSize
    Item --> ClothingSize
    Item --> Condition
    Message --> AgentResponse
```

### 6.2 Diagrama de Classes — Interfaces de Repositório

```mermaid
classDiagram
    class IAuthRepository {
        <<interface>>
        +loginWithGoogle(code: string) Promise~Session~
        +logout() Promise~void~
        +getSession() Promise~Session | null~
    }

    class IItemRepository {
        <<interface>>
        +create(data: CreateItemInput) Promise~Item~
        +findById(id: string) Promise~Item~
        +delete(id: string) Promise~void~
    }

    class ICatalogRepository {
        <<interface>>
        +fetch(filter: Filter) Promise~Item[]~
    }

    class IChildRepository {
        <<interface>>
        +create(data: CreateChildInput) Promise~Child~
        +findAll() Promise~Child[]~
        +findById(id: string) Promise~Child~
        +addMeasurement(childId: string, data: MeasurementInput) Promise~GrowthRecord~
    }

    class IChatRepository {
        <<interface>>
        +sendMessage(userId: string, childId: string, message: string) AsyncIterable~AgentResponse~
    }

    class INotificationRepository {
        <<interface>>
        +findAll() Promise~Notification[]~
        +markAsRead(id: string) Promise~void~
        +subscribe() AsyncIterable~Notification~
    }

    class HttpAuthRepository {
        +loginWithGoogle(code) Promise~Session~
        +logout() Promise~void~
        +getSession() Promise~Session | null~
    }

    class HttpItemRepository {
        +create(data) Promise~Item~
        +findById(id) Promise~Item~
        +delete(id) Promise~void~
    }

    class HttpCatalogRepository {
        +fetch(filter) Promise~Item[]~
    }

    class HttpChildRepository {
        +create(data) Promise~Child~
        +findAll() Promise~Child[]~
        +findById(id) Promise~Child~
        +addMeasurement(childId, data) Promise~GrowthRecord~
    }

    class SseChatRepository {
        +sendMessage(userId, childId, message) AsyncIterable~AgentResponse~
        note: usa fetch + ReadableStream (não EventSource — POST não suporta EventSource)
    }

    class SseNotificationRepository {
        -EventSource sse
        +findAll() Promise~Notification[]~
        +markAsRead(id) Promise~void~
        +subscribe() AsyncIterable~Notification~
    }

    IAuthRepository <|.. HttpAuthRepository
    IItemRepository <|.. HttpItemRepository
    ICatalogRepository <|.. HttpCatalogRepository
    IChildRepository <|.. HttpChildRepository
    IChatRepository <|.. SseChatRepository
    INotificationRepository <|.. SseNotificationRepository
```

### 6.3 Use Cases

```mermaid
classDiagram
    class LoginWithGoogle {
        -IAuthRepository auth
        +execute(code: string) Promise~Session~
    }

    class Logout {
        -IAuthRepository auth
        +execute() Promise~void~
    }

    class FetchCatalog {
        -ICatalogRepository catalog
        +execute(filter: Filter) Promise~Item[]~
    }

    class CreateItem {
        -IItemRepository items
        +execute(data: CreateItemInput) Promise~Item~
    }

    class FetchItem {
        -IItemRepository items
        +execute(id: string) Promise~Item~
    }

    class RegisterChild {
        -IChildRepository children
        +execute(data: CreateChildInput) Promise~Child~
    }

    class AddMeasurement {
        -IChildRepository children
        +execute(childId: string, data: MeasurementInput) Promise~GrowthRecord~
    }

    class ComputeGrowthCurve {
        +execute(records: GrowthRecord[]) GrowthCurvePoint[]
    }

    class SendChatMessage {
        -IChatRepository chat
        +execute(userId: string, childId: string, message: string) AsyncIterable~AgentResponse~
    }

    class MarkNotificationAsRead {
        -INotificationRepository notifications
        +execute(id: string) Promise~void~
    }

    LoginWithGoogle --> IAuthRepository
    Logout --> IAuthRepository
    FetchCatalog --> ICatalogRepository
    CreateItem --> IItemRepository
    FetchItem --> IItemRepository
    RegisterChild --> IChildRepository
    AddMeasurement --> IChildRepository
    SendChatMessage --> IChatRepository
    MarkNotificationAsRead --> INotificationRepository
```

### 6.4 Diagramas de Estado

#### Estado de um Item

```mermaid
stateDiagram-v2
    [*] --> active : vendedor cria peça
    active --> paused : vendedor pausa
    paused --> active : vendedor reativa
    active --> sold : comprador faz contato e vendedor marca como vendido
    sold --> [*]
    paused --> [*] : vendedor deleta
    active --> [*] : vendedor deleta
```

#### Estado de uma Notificação

```mermaid
stateDiagram-v2
    [*] --> unread : agente cria notificação
    unread --> read : usuário abre /notifications ou clica no badge
    read --> [*]
```

#### Estado da Sessão de Chat

```mermaid
stateDiagram-v2
    [*] --> idle : ChatPanel montado
    idle --> sending : usuário submete mensagem
    sending --> streaming : API inicia SSE stream
    streaming --> idle : stream encerrado (done chunk)
    streaming --> error : SSE erro / timeout
    error --> idle : usuário retenta
```

---

## 7. SDK — `packages/ui`

### 7.1 Hierarquia de Componentes

```mermaid
classDiagram
    class ComponentRegistry {
        +Map~string, SvelteComponent~ registry
        +register(name: string, component: SvelteComponent) void
        +resolve(name: string) SvelteComponent
    }

    class DynamicRenderer {
        +props: AgentResponse
        +renders component from registry
    }

    class Card {
        +string image
        +string title
        +number price
        +string badge
    }

    class Carousel {
        +CarouselItem[] items
        +boolean autoplay
    }

    class ItemList {
        +Item[] items
        +layout: grid | list
    }

    class Button {
        +variant: primary | secondary | ghost
        +size: sm | md | lg
        +boolean loading
        +boolean disabled
    }

    class Input {
        +type: text | email | password | number
        +string label
        +string? error
        +string? hint
    }

    class Badge {
        +string label
        +string color
    }

    class FilterBar {
        +Filter[] filters
        +string[] active
    }

    class Modal {
        +boolean open
        +string title
    }

    class Notification {
        +type: info | success | warning | error
        +string message
    }

    class ChatInput {
        +boolean loading
        +string placeholder
    }

    class Avatar {
        +string src
        +string name
        +size: sm | md | lg
    }

    class Spinner {
        +size: sm | md | lg
    }

    class Icon {
        +string name
        +size: sm | md | lg
    }

    DynamicRenderer --> ComponentRegistry : resolve
    ComponentRegistry --> Card
    ComponentRegistry --> Carousel
    ComponentRegistry --> ItemList
    ComponentRegistry --> FilterBar
    ComponentRegistry --> Badge
    ComponentRegistry --> Button
    Carousel --> Card : renders items
```

### 7.2 Contrato DynamicRenderer

Componentes renderizáveis pelo agente **não recebem callbacks como props**. O `DynamicRenderer` injeta um mapa de handlers fixos:

```ts
// packages/ui/src/lib/components/DynamicRenderer/DynamicRenderer.svelte
// O app passa um handlerMap ao inicializar; o agente não tem acesso a ele
type HandlerMap = {
  onItemSelect?: (item: Item) => void
  onFilterChange?: (filter: Filter) => void
}
```

---

## 8. Agente IA — `apps/agents`

### 8.1 Diagrama de Estado — Grafo Reativo (chat)

```mermaid
stateDiagram-v2
    [*] --> interpret_intent : recebe ChatRequest
    interpret_intent --> fetch_items : intent extraído
    fetch_items --> rank_items : itens retornados da API
    rank_items --> format_response : itens ranqueados
    format_response --> [*] : stream de ChatChunks enviado
    interpret_intent --> format_response : intent não reconhecido (fallback texto)
```

### 8.2 Diagrama de Estado — Grafo Proativo (growth)

```mermaid
stateDiagram-v2
    [*] --> analyze_curve : recebe GrowthRequest
    analyze_curve --> predict_size : curva calculada
    predict_size --> check_threshold : previsão gerada
    check_threshold --> emit_notification : days_until < 60
    check_threshold --> [*] : days_until >= 60 (sem ação)
    emit_notification --> [*] : POST /internal/notifications
```

### 8.3 Tool Calling Schema — Seleção de Componentes

O nó `format-response` usa tool calling para o LLM escolher qual componente renderizar:

```json
{
  "name": "render_component",
  "description": "Renderiza um componente do SDK no chat do usuário",
  "parameters": {
    "type": "object",
    "properties": {
      "component": {
        "type": "string",
        "enum": ["Carousel", "ItemList", "FilterBar", "Card"]
      },
      "props": {
        "type": "object",
        "description": "Props serializáveis do componente — sem callbacks ou funções"
      }
    },
    "required": ["component", "props"]
  }
}
```

O system prompt inclui o manifesto do SDK com nome, descrição e schema de props de cada componente renderizável.

### 8.4 Tipos TypeScript — Agente

```ts
// Entrada do grafo de chat
interface ChatState {
  userId: string
  childId: string
  message: string
  childContext: ChildContext
  items: Item[]
  response: AgentChunk[]
}

interface ChildContext {
  name: string
  birthDate: string
  currentSize: string
  lastMeasurement: Measurement
}

// Saída do agente (streaming)
// Stream encerra por EOF — não há chunk 'done'
type AgentChunk =
  | { type: 'text'; content: string }
  | { type: 'component'; component: string; props: Record<string, unknown> }

// Entrada do grafo de crescimento
interface GrowthState {
  childId: string
  birthWeight: number
  birthHeight: number
  measurements: Measurement[]
  prediction?: GrowthPrediction
}

interface GrowthPrediction {
  nextSize: string
  daysUntil: number
}
```

---

## 9. API Elixir — `apps/api`

### 9.1 Endpoints

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| POST | `/auth/google` | — | Troca `code` Google → JWT interno |
| GET | `/catalog` | JWT | Lista itens com filtros |
| POST | `/items` | JWT | Cria peça (multipart) |
| GET | `/items/:id` | JWT | Detalhe da peça |
| DELETE | `/items/:id` | JWT | Remove peça (owner) |
| POST | `/children` | JWT | Cadastra criança |
| GET | `/children` | JWT | Lista crianças do usuário |
| POST | `/children/:id/measurements` | JWT | Adiciona medição |
| GET | `/notifications` | JWT | Lista notificações |
| PATCH | `/notifications/:id/read` | JWT | Marca como lida |
| POST | `/agent/chat` | JWT | Envia msg → gRPC → SSE |
| GET | `/sse/notifications?token=<jwt>` | JWT (query) | Canal SSE de notificações push |
| GET | `/api/feature-flags` | JWT | Retorna flags ativas para o frontend |
| GET | `/internal/items` | Internal | Busca itens para o agente (`?size=&category=&gender=`) |
| POST | `/internal/notifications` | Internal | Cria notificação proativa |

### 9.2 Schemas de Request/Response

```ts
// POST /auth/google
Request:  { code: string }
Response: { token: string; user: UserDTO }

// GET /catalog
Query:    { size?, category?, gender?, condition?, page?, limit? }
Response: { items: ItemDTO[]; total: number }

// POST /items
// Limite: máx 5 fotos, 5MB por arquivo, tipos aceitos: image/jpeg, image/png, image/webp
Request:  multipart/form-data { title, description, category, gender, clothing_size, condition, price_cents, photos[] }
Response: { item: ItemDTO }

// GET /api/feature-flags
Response: { flags: { payment_enabled: boolean } }
// Fonte de verdade: tabela feature_flags no banco — frontend NÃO usa env var diretamente

// GET /internal/items?size=P&category=body&gender=unisex
Response: { items: ItemDTO[] }

// POST /internal/notifications
Request:  { user_id, type, title, body, metadata? }
Response: { notification: NotificationDTO }

// POST /children
Request:  { name, birth_date, birth_weight_g, birth_height_cm }
Response: { child: ChildDTO }

// POST /children/:id/measurements
Request:  { weight_g, height_cm, clothing_size, recorded_at? }
Response: { measurement: MeasurementDTO }

// POST /agent/chat → SSE stream
Request:  { child_id, message }
Response: text/event-stream
  data: {"type":"text","content":"Encontrei estas peças:"}
  data: {"type":"component","component":"Carousel","props":{...}}
  data: {"type":"done"}
```

---

## 10. Variáveis de Ambiente

| Variável | Serviço | Descrição |
|----------|---------|-----------|
| `DATABASE_URL` | api | `postgres://user:pass@postgres:5432/babyclothes` |
| `GOOGLE_CLIENT_ID` | api | Client ID do Google OAuth |
| `GOOGLE_CLIENT_SECRET` | api | Client Secret do Google OAuth |
| `JWT_SECRET` | api | Chave para assinar JWTs internos |
| `GRPC_AGENT_URL` | api | `agents:50051` |
| `INTERNAL_API_KEY` | api + agents | Segredo compartilhado para rotas `/internal/*` |
| `S3_BUCKET` | api | Nome do bucket S3/R2 |
| `S3_REGION` | api | Região do bucket |
| `S3_ACCESS_KEY` | api | Access key S3/R2 |
| `S3_SECRET_KEY` | api | Secret key S3/R2 |
| `ANTHROPIC_API_KEY` | agents | Chave da API Anthropic (LLM) |
| `INTERNAL_API_URL` | agents | `http://api:4000` (para HTTP de volta à API) |
| `PUBLIC_API_URL` | web | URL pública da API Elixir |

**Segurança das rotas internas:** o header `X-Internal-Key` é verificado pelo Elixir nas rotas `/internal/*`. O agente envia esse header em todas as chamadas HTTP à API.

---

## 11. Feature Flags

| Flag | Default | Descrição |
|------|---------|-----------|
| `payment_enabled` | `false` | Exibe checkout e fluxo de pagamento (Stripe/Pix) |

Quando `payment_enabled = false`: tela de detalhe exibe apenas contato do anunciante.
Quando `payment_enabled = true`: exibe botão de compra, carrinho e integração de pagamento.

**Fonte de verdade: tabela `feature_flags` no banco.** O frontend busca as flags via `GET /api/feature-flags` ao iniciar a sessão — não usa env vars diretamente para evitar dessincronização.

---

## 11. CLAUDE.md por Pacote

### `apps/web`
```
SvelteKit 2 + Svelte 5 + DDD.
Layers: domain → application → infrastructure → presentation → routes.
Routes import only from lib/presentation/. No business logic in +page.svelte.
Domain layer has zero framework dependencies — pure TypeScript.
Use cases live in application/ — receive repositories as parameters (no DI container).
Infrastructure implements domain interfaces — only layer allowed to fetch/SSE.
State: Svelte 5 runes in presentation/*.svelte.ts — no legacy stores.
Auth: @auth/sveltekit (Google only). Session checked in +layout.server.ts.
Chat: POST to send message, SSE to receive stream. ChatRepository in infrastructure/sse/.
Validation: Zod schemas in domain/*/entities/ — shared client and server.
Feature flags: fetched from GET /api/feature-flags at session start — backend is source of truth.
Tests: vitest (unit, use cases + entities), Playwright (e2e).
```

### `packages/ui`
```
Svelte 5 component library. Use runes ($props, $state). No global stores.
Styles via PostCSS + CSS tokens only — no Tailwind.
Each component lives in its own folder with .svelte, .test.ts, index.ts.
Agent-renderable components: data props only — no callbacks. Handlers injected by DynamicRenderer.
ComponentRegistry is dynamic: consumer registers components at app init.
Build with `yarn build` (@sveltejs/package). Test with `yarn test` (vitest).
Add Storybook story for every new component.
```

### `apps/api`
```
Elixir — Plug + Bandit + Ecto. No Phoenix framework.
Auth: validate Google id_token (JWKS), issue internal JWT.
SSE: chunked response via stream.ex — uses Registry + PubSub for push.
gRPC client: agent_client.ex — calls apps/agents.
Workers: Oban — growth_check_worker runs daily, calls PredictGrowth for all children.
Internal routes (/internal/*): verified via X-Internal-Key header (INTERNAL_API_KEY env var). No JWT.
SSE notifications: token via query string (/sse/notifications?token=...) — EventSource doesn't support headers.
```

### `apps/agents`
```
LangGraph + TypeScript. gRPC server exposing AgentService.
Two graphs: chat.graph (reactive) and growth.graph (proactive).
LLM used in: interpret-intent, format-response nodes (tool calling for component selection).
Component manifest (available SDK components + prop schemas) included in LLM system prompt.
LLM selects components via render_component tool call — props must be serializable (no callbacks).
ChatRequest includes ChildContext (built by Elixir before gRPC call) — agent does not call back for child data.
fetch-items node: HTTP GET to api /internal/items?size=&category=&gender= — not direct DB access.
emit-notification node: HTTP POST to api /internal/notifications — sends user_id from GrowthRequest.
All HTTP calls to /internal/* include X-Internal-Key header.
Stream ends by EOF — no 'done' chunk.
```

---

## 12. Design System & Mockups

Os mockups de referência estão em:
- `mockup-sdk-components.html` — todos os componentes do `packages/ui`
- `mockup-page-components.html` — componentes de página do `apps/web`

**Todo componente deve ser implementado seguindo exatamente os mockups.** Não inventar variações — se o mockup não mostra, o componente não tem.

### 12.1 Tokens CSS

Todos os tokens devem ser definidos em `packages/ui/src/lib/tokens/tokens.css` e consumidos via CSS custom properties. Nenhum valor hardcoded nos componentes.

```css
:root {
  /* Surfaces */
  --color-bg:      #F4F3F0;  /* --of  */
  --color-bg-2:    #ECEAE6;  /* --of2 */
  --color-bg-3:    #E2DFD9;  /* --of3 */
  --color-white:   #FFFFFF;
  --color-black:   #0A0A0A;  /* --bk  */
  --color-black-2: #111111;  /* --bk2 */
  --color-black-3: #1C1C1C;  /* --bk3 */

  /* Brand */
  --color-pink:       #FF3CAC;  /* --pk  */
  --color-pink-light: #FF6EC7;  /* --pk2 */
  --color-pink-soft:  #FFD6EE;  /* --pk3 */

  /* Neutrals */
  --color-gray:   #888888;  /* --gr  */
  --color-gray-2: #BCBCBC;  /* --gr2 */

  /* Typography */
  --font-ui:     'Lato', sans-serif;           /* pesos: 300 400 700 900 */
  --font-serif:  'Cormorant Garamond', serif;  /* sempre italic          */
  --font-body:   Verdana, Geneva, sans-serif;

  /* Radius */
  --radius-sm:   6px;
  --radius-md:   10px;
  --radius-lg:   14px;
  --radius-xl:   18px;
  --radius-pill: 100px;

  /* Shadows */
  --shadow-sm:  0 2px 12px rgba(0,0,0,.06);
  --shadow-md:  0 4px 24px rgba(0,0,0,.10);
  --shadow-lg:  0 12px 40px rgba(0,0,0,.12);
  --shadow-pk:  0 4px 16px rgba(255,60,172,.30);
}
```

### 12.2 Tipografia

| Papel | Fonte | Peso | Uso |
|-------|-------|------|-----|
| Labels, botões, preços | `--font-ui` (Lato) | 700 / 900 | Todo texto de UI |
| Subtítulos elegantes | `--font-serif` (Cormorant Garamond) | 300–600 italic | Subtítulos, eyebrows, detalhes |
| Corpo de texto | `--font-body` (Verdana) | 400 | Descrições, mensagens, placeholders |

Letter-spacing dos labels de UI: `.07em`–`.12em` com `text-transform: uppercase`.

### 12.3 SDK — Componentes (`packages/ui`)

#### Card

```
Tamanhos: sm (148px), md (196px — padrão), lg (240px)
Imagem: sm 115px altura, md 148px, lg 180px
Hover: translateY(-4px) + shadow md + border pink tint
Badge overlay: posição absolute top-left, usa componente Badge
Preço: Lato 900, cor black ou --color-pink
Detalhe abaixo do título: Cormorant Garamond italic, --color-gray
```
Storybook: `Default`, `Small`, `Large`, `WithBadge`, `PinkPrice`, `Hover`

#### Badge

```
Tamanhos: sm (.54rem), md (.62rem — padrão), lg (.72rem)
Variantes de cor: dark (black/white), pk (pink/white), pk-soft (pink bg leve),
  neutral (off-white), green, amber
Forma: pill (border-radius: 100px) ou square (border-radius: 6px — padrão)
```
Storybook: `AllVariants`, `AllSizes`, `Pill`, `OnCard`

#### Button

```
Tamanhos: sm, md (padrão), lg
Variantes: primary (black), pk (pink), secondary (white border), ghost, ghost-pk
Estados: default, hover (translateY -1px), loading (spinner), disabled (opacity .35)
Dark canvas: primary-inv (white/black), ghost-inv
Sempre border-radius: 100px (pill)
```
Storybook: `AllVariants`, `AllSizes`, `Loading`, `Disabled`, `DarkCanvas`

#### Input

```
Base: fundo white, border 1.5px rgba(0,0,0,.12), radius 10px
Focus: border --color-pink + box-shadow pink 3px
Estados: default, focus, error (vermelho), success (verde)
Extras: label acima, hint/error/success abaixo
Variantes compostas: prefix (texto), suffix (botão inline)
```
Storybook: `Default`, `WithLabel`, `WithHint`, `Error`, `Success`, `WithPrefix`, `WithSuffix`

#### FilterBar

```
Chips em pill (border-radius: 100px)
Estado off: fundo white, border sutil, texto muted
Estado on: fundo --color-pink-soft, border --color-pink-light, texto --color-pink
Estado on-dark: fundo black, texto white
```
Storybook: `Default`, `WithActive`, `DarkActive`, `WrappingChips`

#### Avatar

```
Tamanhos: sm (28px), md (40px), lg (56px), xl (72px)
Fills: pk (gradient pink→purple), bk (black), of (off-white — para "sem foto")
Extras: online ring (verde), verified badge (pink tick), stack (overlap -10px)
```
Storybook: `AllSizes`, `AllFills`, `WithOnline`, `WithVerified`, `Stack`

#### Spinner

```
Tamanhos: sm (16px), md (28px), lg (44px)
Variantes: default (black), pk (pink), inv (white — para dark bg)
```
Storybook: `AllSizes`, `Pink`, `Inverted`

#### Toast (Notification)

```
Barra colorida esquerda (3px) indica tipo
Ícone circular com fundo tintado + dot colorida
Tipos: info (blue), success (green), warning (amber), error (red), pk (pink)
Botão fechar: circle pequeno, bg rgba
```
Storybook: `Info`, `Success`, `Warning`, `Error`, `Pink`, `NoClose`

#### ChatInput

```
Container: vidro (backdrop-filter blur), fundo --color-bg
Quick chips acima: sugestões rápidas, hover pink, on-state pink-soft
Textarea: cresce com conteúdo, sem resize
Botão send: circle black, hover scale(1.06)
Loading state: border pink-tint + typing dots animados
```
Storybook: `Default`, `WithQuickChips`, `Loading`, `Disabled`

#### Carousel

```
Header: label pink com linha antes + botões nav circulares (← →)
Track: overflow-x scroll, gap .65rem, scrollbar thin
Nav buttons: hover → fundo black
```
Storybook: `WithCards`, `Empty`, `ManyItems`

#### ItemList

```
Variante lista: cada item com foto 44px, nome+detalhe, preço, seta pink
Variante grid: 3 colunas, foto 68px, nome truncado, preço pink
Hover: lista → translateX(3px) + border pink tint; grid → translateY(-2px)
```
Storybook: `ListLayout`, `GridLayout`, `Empty`

#### Modal

```
Backdrop: rgba(0,0,0,.45), border-radius 14px no container
Modal: fundo white, radius 18px, shadow lg
Header: título Lato 900 + botão close circle
```
Storybook: `Default`, `WithForm`, `WithActions`

#### DynamicRenderer

Não tem Storybook story própria. Testada via stories dos componentes renderizáveis:
cada story de `Carousel`, `Card`, `ItemList` deve incluir uma variante `RenderedByAgent`
que monta o componente a partir de `{ component: 'Carousel', props: {...} }`.

---

### 12.4 Page Components (`apps/web`)

Estes componentes vivem em `apps/web/src/lib/presentation/` e **não fazem parte do SDK** — são específicos da aplicação. Cada um tem story no Storybook do `apps/web` (configuração separada).

#### Topnav

```
Altura: 64px, fixed, z-index 500
Fundo: rgba(244,243,240,.82) + backdrop-filter blur(28px) saturate(180%) — "liquid glass"
Border-bottom: 1px solid rgba(0,0,0,.07) + shadow sutil

Variante Catálogo: logo + busca central (max 300px) + links + botão Anunciar + bell + avatar
Variante Chat: logo + links + ChildSelector inline (margin-left auto) + botão + bell + avatar
Variante Unauthenticated: logo + links + ghost "Entrar com Google" + pk "Começar"
```
Storybook: `Catalog`, `Chat`, `Unauthenticated`

Props: `session: Session | null`, `activeRoute: string`, `children: Child[]` (para o selector)

#### ChildSelector

```
Trigger: pill com avatar gradiente + nome (Lato 900) + tamanho atual (Cormorant italic pink)
Dropdown: lista de crianças, item ativo com fundo pink-soft, check mark pink
Item Add: borda dashed, ícone "+"
```
Storybook: `SingleChild`, `MultipleChildren`, `Open`, `WithActiveChild`

#### NotificationBell + Panel

```
Bell: círculo 34px, ícone CSS puro, dot pink quando há não lidas
Panel: 340px, border-radius 16px, shadow lg
Item unread: fundo rosa leve + barra esquerda pink 3px
Tipos de ícone: growth (pink), match (blue), sys (gray)
```
Storybook: `NoBadge`, `WithBadge`, `PanelEmpty`, `PanelWithItems`, `PanelAllRead`

#### MessageBubble

```
Agent: fundo white, borda sutil, radius 16px 16px 16px 3px
User/Me: fundo black, texto white, radius 16px 16px 3px 16px, alinhado à direita
Seller: mesmo estilo do agent
Status pill: centralizado, fundo pink-soft
Date divider: linha dupla com texto uppercase muted
Typing: 3 dots animados
```
Storybook: `AgentMessage`, `UserMessage`, `SellerMessage`, `StatusPill`, `DateDivider`, `Typing`

#### GrowthBar

```
Eyebrow: Cormorant italic pink com linha antes
Chips de tamanho: past (opacidade .45), cur (white border/black text), nxt (pink-soft)
Progress track: 4px, gradient pink→pink-light
CTAs: fill (black) + outline
Mini variant: 38px avatar black + nome + track + badge size
```
Storybook: `Default`, `Mini`, `FirstSize`, `LastSize`

#### ItemDetail

```
Imagem: 220px altura, badges (new/like_new/used) absolute top-left
Fav button: circle glassmorphism top-right
Eyebrow: Cormorant italic pink
Preço: Lato 900 1.6rem
Seller block: fundo off-white, hover off-white-3, seta pink
Feature flag off: bloco muted "apenas contato" abaixo do seller
Feature flag on: botões de compra (fora do MVP atual)
```
Storybook: `New`, `LikeNew`, `Used`, `ContactOnly`, `WithPayment` (flag=true)

#### AuthScreen

```
Fundo black + radial gradient pink no topo (opacity .15)
Logo centralizada, headline Lato 900, subtítulo Cormorant italic
Botão Google: fundo white, pill, ícone gradiente Google
Divider: linhas finas rgba branca
```
Storybook: `Default`

#### ItemForm

```
Multi-step com progress bar 2px pink no footer
Photo upload: drop zone dashed, hover border pink + fundo pink-soft
Thumbs: 56x56px, último thumb é o botão "+"
Chips de seleção: off-white → on (black) → pk-on (pink-soft) para diferentes campos
Input base: fundo off2, focus border pink + box-shadow
```
Storybook: `Step1Photos`, `Step2Details`, `Step3Sizes`, `Completed`

---

### 12.5 Regras de Implementação

1. **Tokens first** — nenhum valor de cor, fonte ou radius hardcoded. Sempre `var(--color-*)`.
2. **Mockup como contrato** — cada pixel do mockup é intencional. Não simplificar estados ou variantes sem aprovação explícita.
3. **Storybook obrigatório** — todo componente novo deve ter story antes do PR. Story deve cobrir todos os estados visuais listados acima.
4. **Storybook do SDK** (`packages/ui`): roda em `http://localhost:6006`. Config em `packages/ui/.storybook/`.
5. **Storybook do web** (`apps/web`): roda em `http://localhost:6007`. Config em `apps/web/.storybook/`. Importa do SDK via workspace.
6. **Props de story** devem usar dados realistas (nome "Sofia", tamanho "M", preço R$ 35,00 — não "lorem ipsum").
7. **Variante `RenderedByAgent`** obrigatória nos componentes renderizáveis pelo agente (Card, Carousel, ItemList, FilterBar, Badge, Button) — demonstra o path `DynamicRenderer → ComponentRegistry → Component`.
8. **Dark canvas** — componentes com variante dark (Button, Spinner) devem ter story com fundo `--color-black-2`.
9. **Responsive**: componentes do SDK são unidades — não têm breakpoints próprios. O layout responsivo fica nas páginas (`apps/web`).
10. **Animações**: seguir exatamente os timings do mockup (`transition: .2s`, hover `translateY(-4px)`, drip animation do logo `3s ease-in-out`).

---

### 12.6 Storybook — Estrutura de Arquivos

```
packages/ui/src/stories/
├── Button.stories.ts
├── Card.stories.ts
├── Badge.stories.ts
├── Input.stories.ts
├── FilterBar.stories.ts
├── Avatar.stories.ts
├── Spinner.stories.ts
├── Toast.stories.ts
├── ChatInput.stories.ts
├── Carousel.stories.ts
├── ItemList.stories.ts
└── Modal.stories.ts

apps/web/src/stories/
├── Topnav.stories.ts
├── ChildSelector.stories.ts
├── NotificationBell.stories.ts
├── MessageBubble.stories.ts
├── GrowthBar.stories.ts
├── ItemDetail.stories.ts
├── AuthScreen.stories.ts
└── ItemForm.stories.ts
```

Cada story file segue o padrão Storybook CSF 3:

```ts
// packages/ui/src/stories/Card.stories.ts
import type { Meta, StoryObj } from '@storybook/svelte'
import Card from '../lib/components/Card/Card.svelte'

const meta: Meta<typeof Card> = {
  title: 'SDK/Card',
  component: Card,
  tags: ['autodocs'],
}
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    image: 'https://placehold.co/196x148',
    title: 'Macacão manga longa',
    detail: 'Tam. M · Feminino · Seminovo',
    price: 3500, // cents
  },
}

export const RenderedByAgent: Story = {
  name: 'Rendered by Agent (DynamicRenderer)',
  render: () => ({
    // monta via registry para demonstrar o path do agente
    Component: DynamicRenderer,
    props: {
      message: {
        type: 'component',
        component: 'Card',
        props: { image: '...', title: 'Macacão manga longa', price: 3500 },
      },
    },
  }),
}
```
