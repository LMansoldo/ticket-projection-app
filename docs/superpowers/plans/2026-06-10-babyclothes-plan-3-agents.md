# BabyClothes — Plan 3: Agents `apps/agents` (LangGraph + gRPC)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the full `apps/agents` microservice — two LangGraph graphs (chat + growth), an internal HTTP ApiClient, a component manifest system prompt, and a production gRPC server replacing the Plan 0 stub. All nodes are individually testable with mocked LLM and ApiClient.

**Architecture:** Two graphs share a set of typed nodes. The gRPC server (`src/grpc/server.ts`) is the single entry point: it receives `ChatRequest` and `GrowthRequest`, runs the appropriate graph, and streams or returns results. The LLM is only invoked in `interpretIntent` and `formatResponse` nodes — all other nodes are deterministic. HTTP calls to the Elixir API go through a single `ApiClient` class, always with `X-Internal-Key`.

**Tech Stack:** Node 22, TypeScript 5, LangGraph 0.2, @langchain/anthropic, @grpc/grpc-js

**Prerequisite:** Plan 0 completo (gRPC stub em `apps/agents/src/index.ts`, proto definido em `proto/agent.proto`)

---

## File Map

```
apps/agents/
├── package.json                      (existing — add vitest config)
├── vitest.config.ts                  (new)
├── src/
│   ├── index.ts                      (existing stub — updated in Task 15)
│   ├── types/
│   │   └── index.ts                  (Task 2)
│   ├── api-client/
│   │   └── ApiClient.ts              (Task 3)
│   ├── prompts/
│   │   └── component-manifest.ts     (Task 4)
│   ├── nodes/
│   │   ├── interpretIntent.ts        (Task 5)
│   │   ├── fetchItems.ts             (Task 6)
│   │   ├── rankItems.ts              (Task 7)
│   │   ├── formatResponse.ts         (Task 8)
│   │   ├── analyzeCurve.ts           (Task 10)
│   │   ├── predictSize.ts            (Task 11)
│   │   ├── checkThreshold.ts         (Task 12)
│   │   └── emitNotification.ts       (Task 13)
│   ├── graphs/
│   │   ├── chat.graph.ts             (Task 9)
│   │   └── growth.graph.ts           (Task 14)
│   └── grpc/
│       └── server.ts                 (Task 15)
```

---

## Task 1: Setup vitest + mocks do LLM e ApiClient

**Files:**
- Edit: `apps/agents/package.json`
- Create: `apps/agents/vitest.config.ts`

- [ ] **Step 1: Adicionar vitest ao package.json e criar config**

Edite `apps/agents/package.json` — substitua o bloco `"devDependencies"` e `"scripts"`:

```json
{
  "name": "@babyclothes/agents",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "scripts": {
    "dev":        "tsx watch src/index.ts",
    "build":      "tsc --outDir dist",
    "start":      "node dist/index.js",
    "test":       "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@anthropic-ai/sdk":    "^0.30.0",
    "@grpc/grpc-js":        "^1.11.0",
    "@grpc/proto-loader":   "^0.7.0",
    "@langchain/anthropic": "^0.3.0",
    "@langchain/langgraph": "^0.2.0",
    "@langchain/core":      "^0.3.0"
  },
  "devDependencies": {
    "tsx":        "^4.19.0",
    "typescript": "^5.5.0",
    "vitest":     "^2.1.0"
  }
}
```

- [ ] **Step 2: Criar `apps/agents/vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
```

- [ ] **Step 3: Instalar dependências**

Comando: `cd /path/to/babyclothes && yarn install`
Expected: no errors, `@langchain/core` resolvido.

- [ ] **Step 4: Verificar que vitest roda (zero testes)**

Comando: `cd apps/agents && yarn test`
Expected: `No test files found`

- [ ] **Step 5: Commit**

```bash
git add apps/agents/package.json apps/agents/vitest.config.ts
git commit -m "chore(agents): add vitest config"
```

---

## Task 2: Tipos TypeScript (`src/types/index.ts`)

**Files:**
- Create: `apps/agents/src/types/index.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/types/index.test.ts`:

```ts
import { describe, it, expectTypeOf } from 'vitest'
import type {
  ChatState,
  ChildContext,
  AgentChunk,
  GrowthState,
  GrowthPrediction,
  Measurement,
  Item,
} from './index.js'

describe('types', () => {
  it('ChatState has required fields', () => {
    expectTypeOf<ChatState>().toHaveProperty('userId')
    expectTypeOf<ChatState>().toHaveProperty('childId')
    expectTypeOf<ChatState>().toHaveProperty('message')
    expectTypeOf<ChatState>().toHaveProperty('childContext')
    expectTypeOf<ChatState>().toHaveProperty('items')
    expectTypeOf<ChatState>().toHaveProperty('response')
  })

  it('AgentChunk is a discriminated union', () => {
    const textChunk: AgentChunk = { type: 'text', content: 'hello' }
    const componentChunk: AgentChunk = {
      type: 'component',
      component: 'Carousel',
      props: { items: [] },
    }
    expectTypeOf(textChunk).toMatchTypeOf<AgentChunk>()
    expectTypeOf(componentChunk).toMatchTypeOf<AgentChunk>()
  })

  it('GrowthState has measurements array', () => {
    expectTypeOf<GrowthState>().toHaveProperty('measurements')
  })

  it('Measurement has all fields', () => {
    expectTypeOf<Measurement>().toHaveProperty('recordedAt')
    expectTypeOf<Measurement>().toHaveProperty('weightG')
    expectTypeOf<Measurement>().toHaveProperty('heightCm')
    expectTypeOf<Measurement>().toHaveProperty('clothingSize')
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- types`
Expected: FAIL (módulo não existe)

- [ ] **Step 3: Implementar `src/types/index.ts`**

```ts
// Clothing sizes in order — used by growth graph
export const CLOTHING_SIZES = ['RN', 'P', 'M', 'G', 'GG', '1', '2', '3', '4', '6', '8'] as const
export type ClothingSize = (typeof CLOTHING_SIZES)[number]

export interface Measurement {
  recordedAt: string   // ISO 8601
  weightG: number
  heightCm: number
  clothingSize: string
}

export interface ChildContext {
  name: string
  birthDate: string    // ISO 8601 date
  currentSize: string
  lastMeasurement: Measurement
}

export interface Item {
  id: string
  title: string
  description?: string
  category: string
  gender: string
  clothingSize: string
  condition: string
  priceCents: number
  photoUrls: string[]
}

// Discriminated union — stream ends by EOF, no 'done' chunk
export type AgentChunk =
  | { type: 'text'; content: string }
  | { type: 'component'; component: string; props: Record<string, unknown> }

// Chat graph state
export interface ChatState {
  userId: string
  childId: string
  message: string
  childContext: ChildContext
  items: Item[]
  response: AgentChunk[]
}

// Extracted intent from the interpretIntent node
export interface IntentResult {
  size?: string
  category?: string
  gender?: string
  recognized: boolean
}

export interface GrowthPrediction {
  nextSize: string
  daysUntil: number
}

// Growth graph state
export interface GrowthState {
  childId: string
  userId: string
  birthWeight: number
  birthHeight: number
  measurements: Measurement[]
  prediction?: GrowthPrediction
  // Linear regression results
  weightSlopeGPerDay?: number
  heightSlopeCmPerDay?: number
}
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- types`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/types/
git commit -m "feat(agents): add shared TypeScript types"
```

---

## Task 3: ApiClient (`src/api-client/ApiClient.ts`)

**Files:**
- Create: `apps/agents/src/api-client/ApiClient.ts`
- Create: `apps/agents/src/api-client/ApiClient.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/api-client/ApiClient.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ApiClient } from './ApiClient.js'

// Mock global fetch
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('ApiClient', () => {
  let client: ApiClient

  beforeEach(() => {
    client = new ApiClient('http://api:4000', 'test-internal-key')
    mockFetch.mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('getItems', () => {
    it('sends GET request to /internal/items with query params', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [
            {
              id: 'item-1',
              title: 'Macacão',
              category: 'body',
              gender: 'unisex',
              clothing_size: 'M',
              condition: 'like_new',
              price_cents: 2500,
              photo_urls: [],
            },
          ],
        }),
      })

      const items = await client.getItems({ size: 'M', category: 'body', gender: 'unisex' })

      expect(mockFetch).toHaveBeenCalledOnce()
      const [url, opts] = mockFetch.mock.calls[0] as [string, RequestInit]
      expect(url).toBe('http://api:4000/internal/items?size=M&category=body&gender=unisex')
      expect(opts.headers).toMatchObject({ 'X-Internal-Key': 'test-internal-key' })
      expect(items).toHaveLength(1)
      expect(items[0].clothingSize).toBe('M')
    })

    it('omits undefined query params', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ items: [] }),
      })

      await client.getItems({ size: 'P' })

      const [url] = mockFetch.mock.calls[0] as [string, RequestInit]
      expect(url).toBe('http://api:4000/internal/items?size=P')
    })

    it('throws on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: async () => 'Internal Server Error',
      })

      await expect(client.getItems({})).rejects.toThrow('ApiClient: GET /internal/items failed: 500')
    })
  })

  describe('createNotification', () => {
    it('sends POST to /internal/notifications with X-Internal-Key', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ notification: { id: 'notif-1' } }),
      })

      await client.createNotification({
        userId: 'user-1',
        type: 'growth_prediction',
        title: 'Sofia vai crescer em breve',
        body: 'Prepare o tamanho G!',
        metadata: { nextSize: 'G', daysUntil: 30 },
      })

      expect(mockFetch).toHaveBeenCalledOnce()
      const [url, opts] = mockFetch.mock.calls[0] as [string, RequestInit]
      expect(url).toBe('http://api:4000/internal/notifications')
      expect(opts.method).toBe('POST')
      expect(opts.headers).toMatchObject({
        'X-Internal-Key': 'test-internal-key',
        'Content-Type': 'application/json',
      })
      const body = JSON.parse(opts.body as string)
      expect(body.user_id).toBe('user-1')
      expect(body.type).toBe('growth_prediction')
    })

    it('throws on non-ok response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 422,
        text: async () => 'Unprocessable',
      })

      await expect(
        client.createNotification({
          userId: 'u1',
          type: 'growth_prediction',
          title: 't',
          body: 'b',
        }),
      ).rejects.toThrow('ApiClient: POST /internal/notifications failed: 422')
    })
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- ApiClient`
Expected: FAIL (módulo não existe)

- [ ] **Step 3: Implementar `src/api-client/ApiClient.ts`**

```ts
import type { Item } from '../types/index.js'

export interface GetItemsParams {
  size?: string
  category?: string
  gender?: string
}

export interface CreateNotificationParams {
  userId: string
  type: string
  title: string
  body: string
  metadata?: Record<string, unknown>
}

// Maps snake_case API response to camelCase Item
function mapItem(raw: Record<string, unknown>): Item {
  return {
    id: raw['id'] as string,
    title: raw['title'] as string,
    description: raw['description'] as string | undefined,
    category: raw['category'] as string,
    gender: raw['gender'] as string,
    clothingSize: raw['clothing_size'] as string,
    condition: raw['condition'] as string,
    priceCents: raw['price_cents'] as number,
    photoUrls: (raw['photo_urls'] as string[] | undefined) ?? [],
  }
}

export class ApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly internalKey: string,
  ) {}

  async getItems(params: GetItemsParams): Promise<Item[]> {
    const qs = new URLSearchParams()
    if (params.size) qs.set('size', params.size)
    if (params.category) qs.set('category', params.category)
    if (params.gender) qs.set('gender', params.gender)

    const qsStr = qs.toString()
    const url = `${this.baseUrl}/internal/items${qsStr ? `?${qsStr}` : ''}`

    const res = await fetch(url, {
      headers: { 'X-Internal-Key': this.internalKey },
    })

    if (!res.ok) {
      throw new Error(`ApiClient: GET /internal/items failed: ${res.status}`)
    }

    const data = (await res.json()) as { items: Record<string, unknown>[] }
    return data.items.map(mapItem)
  }

  async createNotification(params: CreateNotificationParams): Promise<void> {
    const url = `${this.baseUrl}/internal/notifications`

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'X-Internal-Key': this.internalKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        user_id: params.userId,
        type: params.type,
        title: params.title,
        body: params.body,
        metadata: params.metadata,
      }),
    })

    if (!res.ok) {
      throw new Error(`ApiClient: POST /internal/notifications failed: ${res.status}`)
    }
  }
}
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- ApiClient`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/api-client/
git commit -m "feat(agents): add ApiClient for internal API calls"
```

---

## Task 4: Component Manifest (`src/prompts/component-manifest.ts`)

**Files:**
- Create: `apps/agents/src/prompts/component-manifest.ts`
- Create: `apps/agents/src/prompts/component-manifest.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/prompts/component-manifest.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { COMPONENT_MANIFEST } from './component-manifest.js'

describe('COMPONENT_MANIFEST', () => {
  it('is a non-empty string', () => {
    expect(typeof COMPONENT_MANIFEST).toBe('string')
    expect(COMPONENT_MANIFEST.length).toBeGreaterThan(100)
  })

  it('mentions all renderable components', () => {
    expect(COMPONENT_MANIFEST).toContain('Carousel')
    expect(COMPONENT_MANIFEST).toContain('ItemList')
    expect(COMPONENT_MANIFEST).toContain('Card')
    expect(COMPONENT_MANIFEST).toContain('FilterBar')
    expect(COMPONENT_MANIFEST).toContain('Badge')
    expect(COMPONENT_MANIFEST).toContain('Button')
  })

  it('describes props for Carousel', () => {
    expect(COMPONENT_MANIFEST).toContain('items')
  })

  it('describes props for Card', () => {
    expect(COMPONENT_MANIFEST).toContain('title')
    expect(COMPONENT_MANIFEST).toContain('priceCents')
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- component-manifest`
Expected: FAIL

- [ ] **Step 3: Implementar `src/prompts/component-manifest.ts`**

```ts
/**
 * Component manifest — included in the LLM system prompt so the model knows
 * which components it can render and what props each expects.
 *
 * Props must always be serializable (no callbacks, no functions).
 */
export const COMPONENT_MANIFEST = `
## Renderable SDK Components

You can render any of the following components using the \`render_component\` tool.
All props must be serializable JSON — no callbacks or functions.

---

### Card
Displays a single item card with image, title, detail text, and price.

Props:
- image: string — URL of the item photo
- title: string — item title (max 40 chars)
- detail: string — subtitle (e.g. "Tam. M · Feminino · Seminovo")
- priceCents: number — price in cents (e.g. 2500 = R$ 25,00)
- badge?: string — optional label overlay (e.g. "Novo", "Seminovo")

Use when: presenting a single specific item.

---

### Carousel
Horizontal scrollable row of item cards.

Props:
- label: string — section title (e.g. "Sugestões para Sofia")
- items: Array<{ id, image, title, detail, priceCents, badge? }> — min 2, max 10 items

Use when: presenting 2–10 items in a browsable way.

---

### ItemList
Vertical list or grid of items.

Props:
- items: Array<{ id, image, title, detail, priceCents }> — min 1, max 20
- layout: "list" | "grid" — defaults to "list"

Use when: presenting more than 10 items, or when the user prefers a list view.

---

### FilterBar
Horizontal row of filter chips.

Props:
- filters: Array<{ label: string; value: string }> — available filter options
- active: string[] — currently active values

Use when: the user wants to narrow down results by size, category, or gender.

---

### Badge
An inline colored label.

Props:
- label: string
- color: "dark" | "pk" | "pk-soft" | "neutral" | "green" | "amber"
- shape?: "pill" | "square" — defaults to "square"

Use when: highlighting a status, tag, or attribute inline in a text response.

---

### Button
An action button.

Props:
- label: string
- variant: "primary" | "pk" | "secondary" | "ghost"
- href?: string — if set, renders as a link

Use when: presenting a clear call-to-action (e.g. "Ver todos", "Filtrar por tamanho M").

---

## When to use text vs components

- Use plain text for greetings, clarifications, and messages with no items.
- Use Carousel when returning 2–10 items from a search.
- Use ItemList when returning more than 10 items or when requested.
- Use FilterBar when the intent is ambiguous and you need the user to narrow down.
- Never use Card alone — embed it inside Carousel or ItemList via their items array.
`.trim()
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- component-manifest`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/prompts/
git commit -m "feat(agents): add component manifest for LLM system prompt"
```

---

## Task 5: Nó `interpretIntent`

**Files:**
- Create: `apps/agents/src/nodes/interpretIntent.ts`
- Create: `apps/agents/src/nodes/interpretIntent.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/nodes/interpretIntent.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest'
import { interpretIntent } from './interpretIntent.js'
import type { ChatState } from '../types/index.js'

// Mock @langchain/anthropic
vi.mock('@langchain/anthropic', () => ({
  ChatAnthropic: vi.fn().mockImplementation(() => ({
    withStructuredOutput: vi.fn().mockReturnValue({
      invoke: vi.fn(),
    }),
  })),
}))

const baseState: ChatState = {
  userId: 'user-1',
  childId: 'child-1',
  message: 'quero ver bodies tamanho M para menina',
  childContext: {
    name: 'Sofia',
    birthDate: '2024-01-01',
    currentSize: 'M',
    lastMeasurement: {
      recordedAt: '2025-06-01',
      weightG: 8500,
      heightCm: 68,
      clothingSize: 'M',
    },
  },
  items: [],
  response: [],
}

describe('interpretIntent', () => {
  it('returns recognized: true with extracted fields when LLM returns valid intent', async () => {
    const { ChatAnthropic } = await import('@langchain/anthropic')
    const mockInvoke = vi.fn().mockResolvedValue({
      size: 'M',
      category: 'body',
      gender: 'female',
      recognized: true,
    })
    vi.mocked(ChatAnthropic).mockImplementation(() => ({
      withStructuredOutput: vi.fn().mockReturnValue({ invoke: mockInvoke }),
    }) as any)

    const result = await interpretIntent(baseState)

    expect(result.intent).toMatchObject({
      size: 'M',
      category: 'body',
      gender: 'female',
      recognized: true,
    })
  })

  it('returns recognized: false when LLM cannot extract intent', async () => {
    const { ChatAnthropic } = await import('@langchain/anthropic')
    const mockInvoke = vi.fn().mockResolvedValue({
      recognized: false,
    })
    vi.mocked(ChatAnthropic).mockImplementation(() => ({
      withStructuredOutput: vi.fn().mockReturnValue({ invoke: mockInvoke }),
    }) as any)

    const result = await interpretIntent({ ...baseState, message: 'oi tudo bem?' })

    expect(result.intent?.recognized).toBe(false)
  })

  it('includes child name and current size in the LLM prompt', async () => {
    const { ChatAnthropic } = await import('@langchain/anthropic')
    const mockInvoke = vi.fn().mockResolvedValue({ recognized: false })
    vi.mocked(ChatAnthropic).mockImplementation(() => ({
      withStructuredOutput: vi.fn().mockReturnValue({ invoke: mockInvoke }),
    }) as any)

    await interpretIntent(baseState)

    const callArgs = mockInvoke.mock.calls[0][0] as unknown[]
    const promptStr = JSON.stringify(callArgs)
    expect(promptStr).toContain('Sofia')
    expect(promptStr).toContain('M')
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- interpretIntent`
Expected: FAIL

- [ ] **Step 3: Implementar `src/nodes/interpretIntent.ts`**

```ts
import { ChatAnthropic } from '@langchain/anthropic'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import { z } from 'zod'
import type { ChatState, IntentResult } from '../types/index.js'

const intentSchema = z.object({
  size: z.string().optional().describe('Clothing size (RN, P, M, G, GG, 1, 2, 3, 4, 6, 8)'),
  category: z.string().optional().describe('Item category (e.g. body, macacão, casaco, calça)'),
  gender: z.string().optional().describe('Gender: male, female, or unisex'),
  recognized: z
    .boolean()
    .describe(
      'true if the message is about finding baby clothes; false for greetings or off-topic',
    ),
})

export async function interpretIntent(
  state: ChatState,
): Promise<{ intent: IntentResult }> {
  const model = new ChatAnthropic({
    model: 'claude-haiku-4-5-20251001',
    apiKey: process.env['ANTHROPIC_API_KEY'],
  })

  const structured = model.withStructuredOutput(intentSchema)

  const system = new SystemMessage(
    `You are a baby clothing shopping assistant. Extract search intent from the user's message.
Child context:
- Name: ${state.childContext.name}
- Current size: ${state.childContext.currentSize}
- Birth date: ${state.childContext.birthDate}

If the message is about finding baby clothes, set recognized: true and extract size, category, gender.
If the current size is known and the user doesn't specify a size, use the child's current size.
If gender isn't specified, do not set it.
For off-topic messages (greetings, questions about other topics), set recognized: false.`,
  )

  const human = new HumanMessage(state.message)

  const result = await structured.invoke([system, human])

  return {
    intent: {
      size: result.size,
      category: result.category,
      gender: result.gender,
      recognized: result.recognized,
    },
  }
}
```

**Nota:** O tipo de retorno é `{ intent: IntentResult }` — o grafo vai mesclar isso com o estado existente. Adicione `intent` ao `ChatState` no arquivo de tipos:

Edite `apps/agents/src/types/index.ts` — adicione `intent?: IntentResult` à interface `ChatState`:

```ts
export interface ChatState {
  userId: string
  childId: string
  message: string
  childContext: ChildContext
  items: Item[]
  response: AgentChunk[]
  intent?: IntentResult   // ← adicionar esta linha
}
```

E adicione `import { z } from 'zod'` ao package.json — adicione `"zod": "^3.23.0"` às dependencies.

- [ ] **Step 4: Instalar zod**

Comando: `cd apps/agents && yarn add zod`
Expected: zod adicionado ao node_modules.

- [ ] **Step 5: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- interpretIntent`
Expected: PASS (3 tests)

- [ ] **Step 6: Commit**

```bash
git add apps/agents/src/nodes/interpretIntent.ts apps/agents/src/nodes/interpretIntent.test.ts apps/agents/src/types/index.ts apps/agents/package.json
git commit -m "feat(agents): add interpretIntent node"
```

---

## Task 6: Nó `fetchItems`

**Files:**
- Create: `apps/agents/src/nodes/fetchItems.ts`
- Create: `apps/agents/src/nodes/fetchItems.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/nodes/fetchItems.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest'
import { makeFetchItems } from './fetchItems.js'
import type { ChatState } from '../types/index.js'

const mockGetItems = vi.fn()
const mockApiClient = { getItems: mockGetItems } as any

const baseState: ChatState = {
  userId: 'user-1',
  childId: 'child-1',
  message: 'quero bodies tamanho M',
  childContext: {
    name: 'Sofia',
    birthDate: '2024-01-01',
    currentSize: 'M',
    lastMeasurement: {
      recordedAt: '2025-06-01',
      weightG: 8500,
      heightCm: 68,
      clothingSize: 'M',
    },
  },
  items: [],
  response: [],
  intent: { size: 'M', category: 'body', gender: 'female', recognized: true },
}

describe('fetchItems', () => {
  it('calls ApiClient.getItems with intent params', async () => {
    mockGetItems.mockResolvedValue([
      { id: 'i1', title: 'Body M', clothingSize: 'M', category: 'body', gender: 'female', condition: 'new', priceCents: 2000, photoUrls: [] },
    ])

    const fetchItems = makeFetchItems(mockApiClient)
    const result = await fetchItems(baseState)

    expect(mockGetItems).toHaveBeenCalledWith({ size: 'M', category: 'body', gender: 'female' })
    expect(result.items).toHaveLength(1)
  })

  it('returns empty items array when API returns empty', async () => {
    mockGetItems.mockResolvedValue([])
    const fetchItems = makeFetchItems(mockApiClient)
    const result = await fetchItems(baseState)
    expect(result.items).toEqual([])
  })

  it('uses empty params when intent is undefined', async () => {
    mockGetItems.mockResolvedValue([])
    const fetchItems = makeFetchItems(mockApiClient)
    const stateNoIntent = { ...baseState, intent: undefined }
    await fetchItems(stateNoIntent)
    expect(mockGetItems).toHaveBeenCalledWith({ size: undefined, category: undefined, gender: undefined })
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- fetchItems`
Expected: FAIL

- [ ] **Step 3: Implementar `src/nodes/fetchItems.ts`**

```ts
import type { ApiClient } from '../api-client/ApiClient.js'
import type { ChatState, Item } from '../types/index.js'

export function makeFetchItems(apiClient: ApiClient) {
  return async function fetchItems(state: ChatState): Promise<{ items: Item[] }> {
    const items = await apiClient.getItems({
      size: state.intent?.size,
      category: state.intent?.category,
      gender: state.intent?.gender,
    })

    return { items }
  }
}
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- fetchItems`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/nodes/fetchItems.ts apps/agents/src/nodes/fetchItems.test.ts
git commit -m "feat(agents): add fetchItems node"
```

---

## Task 7: Nó `rankItems`

**Files:**
- Create: `apps/agents/src/nodes/rankItems.ts`
- Create: `apps/agents/src/nodes/rankItems.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/nodes/rankItems.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { rankItems } from './rankItems.js'
import type { ChatState, Item } from '../types/index.js'

function makeItem(id: string, clothingSize: string, priceCents = 2000): Item {
  return { id, title: `Item ${id}`, clothingSize, category: 'body', gender: 'unisex', condition: 'new', priceCents, photoUrls: [] }
}

const baseContext = {
  name: 'Sofia',
  birthDate: '2024-01-01',
  currentSize: 'M',
  lastMeasurement: { recordedAt: '2025-06-01', weightG: 8500, heightCm: 68, clothingSize: 'M' },
}

const baseState: ChatState = {
  userId: 'u1',
  childId: 'c1',
  message: '',
  childContext: baseContext,
  items: [],
  response: [],
  intent: { size: 'M', recognized: true },
}

describe('rankItems', () => {
  it('puts exact size match first', () => {
    const items = [makeItem('a', 'G'), makeItem('b', 'M'), makeItem('c', 'P')]
    const result = rankItems({ ...baseState, items })
    expect(result.items[0].id).toBe('b')
  })

  it('keeps relative order among same-size items (sort is stable)', () => {
    const items = [makeItem('a', 'M', 1000), makeItem('b', 'M', 3000), makeItem('c', 'G')]
    const result = rankItems({ ...baseState, items })
    expect(result.items[0].id).toBe('a')
    expect(result.items[1].id).toBe('b')
  })

  it('returns all items even when none match exact size', () => {
    const items = [makeItem('a', 'G'), makeItem('b', 'GG')]
    const result = rankItems({ ...baseState, items })
    expect(result.items).toHaveLength(2)
  })

  it('returns empty array for empty input', () => {
    const result = rankItems({ ...baseState, items: [] })
    expect(result.items).toEqual([])
  })

  it('uses intent.size when available, falls back to childContext.currentSize', () => {
    const items = [makeItem('a', 'G'), makeItem('b', 'G'), makeItem('c', 'M')]
    // intent.size is 'G', so 'G' items should come first
    const result = rankItems({ ...baseState, intent: { size: 'G', recognized: true }, items })
    expect(result.items[0].id).toBe('a')
    expect(result.items[1].id).toBe('b')
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- rankItems`
Expected: FAIL

- [ ] **Step 3: Implementar `src/nodes/rankItems.ts`**

```ts
import type { ChatState, Item } from '../types/index.js'

export function rankItems(state: ChatState): { items: Item[] } {
  const targetSize = state.intent?.size ?? state.childContext.currentSize

  const ranked = [...state.items].sort((a, b) => {
    const aExact = a.clothingSize === targetSize ? 0 : 1
    const bExact = b.clothingSize === targetSize ? 0 : 1
    return aExact - bExact
  })

  return { items: ranked }
}
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- rankItems`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/nodes/rankItems.ts apps/agents/src/nodes/rankItems.test.ts
git commit -m "feat(agents): add rankItems node (deterministic size ranking)"
```

---

## Task 8: Nó `formatResponse` (tool calling)

**Files:**
- Create: `apps/agents/src/nodes/formatResponse.ts`
- Create: `apps/agents/src/nodes/formatResponse.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/nodes/formatResponse.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest'
import { formatResponse } from './formatResponse.js'
import type { ChatState, Item } from '../types/index.js'

vi.mock('@langchain/anthropic', () => ({
  ChatAnthropic: vi.fn(),
}))

function makeItem(id: string): Item {
  return {
    id,
    title: `Item ${id}`,
    clothingSize: 'M',
    category: 'body',
    gender: 'unisex',
    condition: 'new',
    priceCents: 2000,
    photoUrls: [`https://img.example.com/${id}.jpg`],
  }
}

const baseState: ChatState = {
  userId: 'u1',
  childId: 'c1',
  message: 'quero bodies tamanho M',
  childContext: {
    name: 'Sofia',
    birthDate: '2024-01-01',
    currentSize: 'M',
    lastMeasurement: { recordedAt: '2025-06-01', weightG: 8500, heightCm: 68, clothingSize: 'M' },
  },
  items: [makeItem('i1'), makeItem('i2'), makeItem('i3')],
  response: [],
  intent: { size: 'M', recognized: true },
}

describe('formatResponse', () => {
  it('returns component chunk when LLM calls render_component tool', async () => {
    const { ChatAnthropic } = await import('@langchain/anthropic')
    vi.mocked(ChatAnthropic).mockImplementation(() => ({
      bindTools: vi.fn().mockReturnValue({
        invoke: vi.fn().mockResolvedValue({
          tool_calls: [
            {
              name: 'render_component',
              args: {
                component: 'Carousel',
                props: {
                  label: 'Bodies para Sofia',
                  items: [{ id: 'i1', title: 'Item i1', priceCents: 2000 }],
                },
              },
            },
          ],
          content: '',
        }),
      }),
    }) as any)

    const result = await formatResponse(baseState)

    expect(result.response).toHaveLength(1)
    expect(result.response[0].type).toBe('component')
    if (result.response[0].type === 'component') {
      expect(result.response[0].component).toBe('Carousel')
      expect(result.response[0].props).toMatchObject({ label: 'Bodies para Sofia' })
    }
  })

  it('returns text chunk when LLM does not call tool (plain text response)', async () => {
    const { ChatAnthropic } = await import('@langchain/anthropic')
    vi.mocked(ChatAnthropic).mockImplementation(() => ({
      bindTools: vi.fn().mockReturnValue({
        invoke: vi.fn().mockResolvedValue({
          tool_calls: [],
          content: 'Não encontrei peças para esse filtro. Tente outro tamanho!',
        }),
      }),
    }) as any)

    const result = await formatResponse({ ...baseState, items: [] })

    expect(result.response).toHaveLength(1)
    expect(result.response[0].type).toBe('text')
    if (result.response[0].type === 'text') {
      expect(result.response[0].content).toContain('Não encontrei')
    }
  })

  it('returns fallback text chunk when intent was not recognized', async () => {
    const { ChatAnthropic } = await import('@langchain/anthropic')
    vi.mocked(ChatAnthropic).mockImplementation(() => ({
      bindTools: vi.fn().mockReturnValue({
        invoke: vi.fn().mockResolvedValue({
          tool_calls: [],
          content: 'Olá! Posso ajudar a encontrar roupas para sua criança.',
        }),
      }),
    }) as any)

    const result = await formatResponse({
      ...baseState,
      items: [],
      intent: { recognized: false },
    })

    expect(result.response[0].type).toBe('text')
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- formatResponse`
Expected: FAIL

- [ ] **Step 3: Implementar `src/nodes/formatResponse.ts`**

```ts
import { ChatAnthropic } from '@langchain/anthropic'
import { HumanMessage, SystemMessage } from '@langchain/core/messages'
import type { AgentChunk, ChatState } from '../types/index.js'
import { COMPONENT_MANIFEST } from '../prompts/component-manifest.js'

const renderComponentTool = {
  name: 'render_component',
  description: 'Renders a UI component from the SDK in the user chat.',
  schema: {
    type: 'object' as const,
    properties: {
      component: {
        type: 'string',
        enum: ['Carousel', 'ItemList', 'FilterBar', 'Card'],
        description: 'The component name to render.',
      },
      props: {
        type: 'object',
        description: 'Serializable props for the component — no callbacks.',
      },
    },
    required: ['component', 'props'],
  },
}

export async function formatResponse(
  state: ChatState,
): Promise<{ response: AgentChunk[] }> {
  const model = new ChatAnthropic({
    model: 'claude-sonnet-4-6',
    apiKey: process.env['ANTHROPIC_API_KEY'],
  })

  const modelWithTools = model.bindTools([renderComponentTool])

  const itemsSummary =
    state.items.length > 0
      ? state.items
          .slice(0, 10)
          .map(
            (item) =>
              `- ${item.title} | size: ${item.clothingSize} | R$ ${(item.priceCents / 100).toFixed(2)} | id: ${item.id} | photo: ${item.photoUrls[0] ?? ''}`,
          )
          .join('\n')
      : 'No items found.'

  const system = new SystemMessage(
    `You are a helpful baby clothes shopping assistant.
Child: ${state.childContext.name} (size ${state.childContext.currentSize}).
User message: "${state.message}"

${COMPONENT_MANIFEST}

Items available to display:
${itemsSummary}

If items are available, use the render_component tool to display them.
Choose the most appropriate component based on the number of items:
- 1 item → Card (wrapped inside a Carousel with 1 item)
- 2–10 items → Carousel
- >10 items → ItemList

If no items are available or the user message is not about finding items,
respond with a helpful plain text message — do NOT call render_component.`,
  )

  const human = new HumanMessage(state.message)

  const aiMessage = await modelWithTools.invoke([system, human])

  // Tool call takes precedence
  if (aiMessage.tool_calls && aiMessage.tool_calls.length > 0) {
    const call = aiMessage.tool_calls[0]
    const chunk: AgentChunk = {
      type: 'component',
      component: call.args['component'] as string,
      props: call.args['props'] as Record<string, unknown>,
    }
    return { response: [chunk] }
  }

  // Plain text fallback
  const textContent =
    typeof aiMessage.content === 'string'
      ? aiMessage.content
      : JSON.stringify(aiMessage.content)

  return { response: [{ type: 'text', content: textContent }] }
}
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- formatResponse`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/nodes/formatResponse.ts apps/agents/src/nodes/formatResponse.test.ts
git commit -m "feat(agents): add formatResponse node with tool calling"
```

---

## Task 9: Chat graph completo (`src/graphs/chat.graph.ts`)

**Files:**
- Create: `apps/agents/src/graphs/chat.graph.ts`
- Create: `apps/agents/src/graphs/chat.graph.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/graphs/chat.graph.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest'
import { makeChatGraph } from './chat.graph.js'
import type { ChatState } from '../types/index.js'

// Mock all LLM nodes
vi.mock('../nodes/interpretIntent.js', () => ({
  interpretIntent: vi.fn().mockResolvedValue({
    intent: { size: 'M', category: 'body', recognized: true },
  }),
}))

vi.mock('../nodes/formatResponse.js', () => ({
  formatResponse: vi.fn().mockResolvedValue({
    response: [{ type: 'text', content: 'Encontrei bodies tamanho M para Sofia!' }],
  }),
}))

const mockApiClient = {
  getItems: vi.fn().mockResolvedValue([
    {
      id: 'item-1',
      title: 'Body M',
      clothingSize: 'M',
      category: 'body',
      gender: 'unisex',
      condition: 'new',
      priceCents: 2000,
      photoUrls: [],
    },
  ]),
  createNotification: vi.fn(),
}

const initialState: ChatState = {
  userId: 'u1',
  childId: 'c1',
  message: 'quero bodies tamanho M',
  childContext: {
    name: 'Sofia',
    birthDate: '2024-01-01',
    currentSize: 'M',
    lastMeasurement: { recordedAt: '2025-06-01', weightG: 8500, heightCm: 68, clothingSize: 'M' },
  },
  items: [],
  response: [],
}

describe('chat.graph', () => {
  it('runs full happy path and returns response chunks', async () => {
    const graph = makeChatGraph(mockApiClient as any)
    const result = await graph.invoke(initialState)

    expect(result.response).toHaveLength(1)
    expect(result.response[0].type).toBe('text')
  })

  it('skips fetchItems and rankItems when intent is not recognized', async () => {
    const { interpretIntent } = await import('../nodes/interpretIntent.js')
    vi.mocked(interpretIntent).mockResolvedValueOnce({
      intent: { recognized: false },
    })

    const graph = makeChatGraph(mockApiClient as any)
    await graph.invoke(initialState)

    // getItems should not be called when intent is unrecognized
    expect(mockApiClient.getItems).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- chat.graph`
Expected: FAIL

- [ ] **Step 3: Implementar `src/graphs/chat.graph.ts`**

```ts
import { StateGraph, Annotation, END, START } from '@langchain/langgraph'
import type { ApiClient } from '../api-client/ApiClient.js'
import type { AgentChunk, ChatState, IntentResult, Item } from '../types/index.js'
import { interpretIntent } from '../nodes/interpretIntent.js'
import { makeFetchItems } from '../nodes/fetchItems.js'
import { rankItems } from '../nodes/rankItems.js'
import { formatResponse } from '../nodes/formatResponse.js'

// LangGraph Annotation — defines how state fields are merged
const ChatAnnotation = Annotation.Root({
  userId: Annotation<string>(),
  childId: Annotation<string>(),
  message: Annotation<string>(),
  childContext: Annotation<ChatState['childContext']>(),
  items: Annotation<Item[]>({ reducer: (_, next) => next, default: () => [] }),
  response: Annotation<AgentChunk[]>({ reducer: (_, next) => next, default: () => [] }),
  intent: Annotation<IntentResult | undefined>({ reducer: (_, next) => next, default: () => undefined }),
})

// Routing function after interpretIntent
function routeAfterIntent(state: typeof ChatAnnotation.State): 'fetchItems' | 'formatResponse' {
  return state.intent?.recognized ? 'fetchItems' : 'formatResponse'
}

export function makeChatGraph(apiClient: ApiClient) {
  const fetchItems = makeFetchItems(apiClient)

  const graph = new StateGraph(ChatAnnotation)
    .addNode('interpretIntent', interpretIntent)
    .addNode('fetchItems', fetchItems)
    .addNode('rankItems', rankItems)
    .addNode('formatResponse', formatResponse)
    .addEdge(START, 'interpretIntent')
    .addConditionalEdges('interpretIntent', routeAfterIntent, {
      fetchItems: 'fetchItems',
      formatResponse: 'formatResponse',
    })
    .addEdge('fetchItems', 'rankItems')
    .addEdge('rankItems', 'formatResponse')
    .addEdge('formatResponse', END)

  return graph.compile()
}
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- chat.graph`
Expected: PASS (2 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/graphs/chat.graph.ts apps/agents/src/graphs/chat.graph.test.ts
git commit -m "feat(agents): add chat LangGraph with conditional fallback routing"
```

---

## Task 10: Nó `analyzeCurve` (regressão linear)

**Files:**
- Create: `apps/agents/src/nodes/analyzeCurve.ts`
- Create: `apps/agents/src/nodes/analyzeCurve.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/nodes/analyzeCurve.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { analyzeCurve } from './analyzeCurve.js'
import type { GrowthState } from '../types/index.js'

function makeState(measurements: Array<{ daysAgo: number; weightG: number; heightCm: number; clothingSize: string }>): GrowthState {
  const now = new Date('2025-06-10')
  return {
    childId: 'c1',
    userId: 'u1',
    birthWeight: 3200,
    birthHeight: 50,
    measurements: measurements.map(({ daysAgo, weightG, heightCm, clothingSize }) => {
      const d = new Date(now)
      d.setDate(d.getDate() - daysAgo)
      return { recordedAt: d.toISOString(), weightG, heightCm, clothingSize }
    }),
  }
}

describe('analyzeCurve', () => {
  it('calculates positive weight slope for growing baby', () => {
    const state = makeState([
      { daysAgo: 90, weightG: 5000, heightCm: 58, clothingSize: 'P' },
      { daysAgo: 60, weightG: 6000, heightCm: 62, clothingSize: 'M' },
      { daysAgo: 30, weightG: 7000, heightCm: 66, clothingSize: 'M' },
    ])
    const result = analyzeCurve(state)
    expect(result.weightSlopeGPerDay).toBeGreaterThan(0)
    expect(result.heightSlopeCmPerDay).toBeGreaterThan(0)
  })

  it('returns slope ~33 g/day for uniform 1000g/month growth', () => {
    const state = makeState([
      { daysAgo: 90, weightG: 5000, heightCm: 58, clothingSize: 'P' },
      { daysAgo: 60, weightG: 6000, heightCm: 62, clothingSize: 'M' },
      { daysAgo: 30, weightG: 7000, heightCm: 66, clothingSize: 'M' },
    ])
    const result = analyzeCurve(state)
    // 1000g per 30 days ≈ 33.3 g/day
    expect(result.weightSlopeGPerDay).toBeCloseTo(33.3, 0)
  })

  it('returns 0 slopes when fewer than 3 measurements', () => {
    const state = makeState([
      { daysAgo: 30, weightG: 7000, heightCm: 66, clothingSize: 'M' },
    ])
    const result = analyzeCurve(state)
    expect(result.weightSlopeGPerDay).toBe(0)
    expect(result.heightSlopeCmPerDay).toBe(0)
  })

  it('handles exactly 3 measurements', () => {
    const state = makeState([
      { daysAgo: 60, weightG: 5000, heightCm: 58, clothingSize: 'P' },
      { daysAgo: 30, weightG: 6000, heightCm: 62, clothingSize: 'M' },
      { daysAgo: 0,  weightG: 7000, heightCm: 66, clothingSize: 'M' },
    ])
    const result = analyzeCurve(state)
    expect(result.weightSlopeGPerDay).toBeGreaterThan(0)
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- analyzeCurve`
Expected: FAIL

- [ ] **Step 3: Implementar `src/nodes/analyzeCurve.ts`**

```ts
import type { GrowthState } from '../types/index.js'

/**
 * Simple ordinary least-squares linear regression.
 * Returns slope (dy/dx) given paired x[] and y[] arrays.
 */
function linearSlope(x: number[], y: number[]): number {
  const n = x.length
  if (n < 2) return 0

  const sumX = x.reduce((a, b) => a + b, 0)
  const sumY = y.reduce((a, b) => a + b, 0)
  const sumXY = x.reduce((acc, xi, i) => acc + xi * (y[i] ?? 0), 0)
  const sumXX = x.reduce((acc, xi) => acc + xi * xi, 0)

  const denom = n * sumXX - sumX * sumX
  if (denom === 0) return 0

  return (n * sumXY - sumX * sumY) / denom
}

export function analyzeCurve(
  state: GrowthState,
): Pick<GrowthState, 'weightSlopeGPerDay' | 'heightSlopeCmPerDay'> {
  const { measurements } = state

  if (measurements.length < 3) {
    return { weightSlopeGPerDay: 0, heightSlopeCmPerDay: 0 }
  }

  // Sort ascending by date
  const sorted = [...measurements].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime(),
  )

  const firstDate = new Date(sorted[0]!.recordedAt).getTime()
  const daysFromFirst = sorted.map(
    (m) => (new Date(m.recordedAt).getTime() - firstDate) / (1000 * 60 * 60 * 24),
  )

  const weightSlopeGPerDay = linearSlope(daysFromFirst, sorted.map((m) => m.weightG))
  const heightSlopeCmPerDay = linearSlope(daysFromFirst, sorted.map((m) => m.heightCm))

  return { weightSlopeGPerDay, heightSlopeCmPerDay }
}
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- analyzeCurve`
Expected: PASS (4 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/nodes/analyzeCurve.ts apps/agents/src/nodes/analyzeCurve.test.ts
git commit -m "feat(agents): add analyzeCurve node (linear regression)"
```

---

## Task 11: Nó `predictSize`

**Files:**
- Create: `apps/agents/src/nodes/predictSize.ts`
- Create: `apps/agents/src/nodes/predictSize.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/nodes/predictSize.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { predictSize } from './predictSize.js'
import type { GrowthState } from '../types/index.js'

function makeState(overrides: Partial<GrowthState> = {}): GrowthState {
  return {
    childId: 'c1',
    userId: 'u1',
    birthWeight: 3200,
    birthHeight: 50,
    measurements: [
      { recordedAt: '2025-03-10T00:00:00Z', weightG: 6000, heightCm: 62, clothingSize: 'M' },
      { recordedAt: '2025-04-10T00:00:00Z', weightG: 7000, heightCm: 66, clothingSize: 'M' },
      { recordedAt: '2025-05-10T00:00:00Z', weightG: 8000, heightCm: 70, clothingSize: 'M' },
    ],
    weightSlopeGPerDay: 33.3,
    heightSlopeCmPerDay: 0.13,
    ...overrides,
  }
}

describe('predictSize', () => {
  it('predicts next size beyond current', () => {
    const result = predictSize(makeState())
    // Current size is 'M' (last measurement). Next should be 'G'
    expect(result.prediction?.nextSize).toBe('G')
  })

  it('returns daysUntil: 999 when slope is 0 (insufficient data)', () => {
    const result = predictSize(makeState({ weightSlopeGPerDay: 0, heightSlopeCmPerDay: 0 }))
    expect(result.prediction?.daysUntil).toBe(999)
  })

  it('returns daysUntil: 999 when fewer than 3 measurements', () => {
    const state = makeState({
      measurements: [
        { recordedAt: '2025-05-10T00:00:00Z', weightG: 8000, heightCm: 70, clothingSize: 'M' },
        { recordedAt: '2025-06-10T00:00:00Z', weightG: 8500, heightCm: 72, clothingSize: 'M' },
      ],
      weightSlopeGPerDay: 16.7,
    })
    const result = predictSize(state)
    expect(result.prediction?.daysUntil).toBe(999)
  })

  it('returns nextSize: 8 (last size) when already at GG or beyond', () => {
    const state = makeState({
      measurements: [
        { recordedAt: '2025-03-10T00:00:00Z', weightG: 20000, heightCm: 110, clothingSize: '8' },
        { recordedAt: '2025-04-10T00:00:00Z', weightG: 21000, heightCm: 114, clothingSize: '8' },
        { recordedAt: '2025-05-10T00:00:00Z', weightG: 22000, heightCm: 118, clothingSize: '8' },
      ],
      weightSlopeGPerDay: 33.3,
    })
    const result = predictSize(state)
    // Already at max size — daysUntil: 999
    expect(result.prediction?.daysUntil).toBe(999)
  })

  it('positive slope produces a finite daysUntil', () => {
    const result = predictSize(makeState({ weightSlopeGPerDay: 33.3 }))
    expect(result.prediction?.daysUntil).toBeGreaterThan(0)
    expect(result.prediction?.daysUntil).toBeLessThan(999)
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- predictSize`
Expected: FAIL

- [ ] **Step 3: Implementar `src/nodes/predictSize.ts`**

```ts
import { CLOTHING_SIZES } from '../types/index.js'
import type { GrowthPrediction, GrowthState } from '../types/index.js'

/**
 * Weight thresholds (grams) that roughly correspond to the upper limit
 * of each clothing size before the baby typically needs the next size.
 * These are heuristic values based on typical Brazilian baby growth charts.
 */
const SIZE_WEIGHT_UPPER_G: Record<string, number> = {
  RN: 3600,
  P:  5000,
  M:  7000,
  G:  9500,
  GG: 12000,
  '1': 14500,
  '2': 17000,
  '3': 19000,
  '4': 21000,
  '6': 24000,
  '8': Infinity,
}

export function predictSize(state: GrowthState): { prediction: GrowthPrediction } {
  const { measurements, weightSlopeGPerDay } = state

  // Need at least 3 measurements for a meaningful prediction
  if (!measurements || measurements.length < 3 || !weightSlopeGPerDay || weightSlopeGPerDay <= 0) {
    const currentSize = measurements.at(-1)?.clothingSize ?? 'M'
    const currentIdx = CLOTHING_SIZES.indexOf(currentSize as any)
    const nextIdx = currentIdx >= 0 && currentIdx + 1 < CLOTHING_SIZES.length ? currentIdx + 1 : -1
    const nextSize = nextIdx >= 0 ? CLOTHING_SIZES[nextIdx]! : (CLOTHING_SIZES.at(-1) ?? '8')
    return { prediction: { nextSize: nextSize as string, daysUntil: 999 } }
  }

  // Sort measurements by date, take the latest
  const sorted = [...measurements].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime(),
  )
  const latest = sorted.at(-1)!
  const currentSize = latest.clothingSize
  const currentWeight = latest.weightG

  const currentIdx = CLOTHING_SIZES.indexOf(currentSize as any)
  if (currentIdx < 0 || currentIdx >= CLOTHING_SIZES.length - 1) {
    // Already at max size
    return { prediction: { nextSize: CLOTHING_SIZES.at(-1) as string, daysUntil: 999 } }
  }

  const nextSize = CLOTHING_SIZES[currentIdx + 1]!
  const upperThreshold = SIZE_WEIGHT_UPPER_G[currentSize] ?? Infinity

  if (upperThreshold === Infinity) {
    return { prediction: { nextSize: nextSize as string, daysUntil: 999 } }
  }

  const gramsNeeded = upperThreshold - currentWeight
  if (gramsNeeded <= 0) {
    // Already past threshold
    return { prediction: { nextSize: nextSize as string, daysUntil: 0 } }
  }

  const daysUntil = Math.round(gramsNeeded / weightSlopeGPerDay)

  return { prediction: { nextSize: nextSize as string, daysUntil } }
}
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- predictSize`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/nodes/predictSize.ts apps/agents/src/nodes/predictSize.test.ts
git commit -m "feat(agents): add predictSize node with size threshold heuristics"
```

---

## Task 12: Nó `checkThreshold`

**Files:**
- Create: `apps/agents/src/nodes/checkThreshold.ts`
- Create: `apps/agents/src/nodes/checkThreshold.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/nodes/checkThreshold.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { checkThreshold } from './checkThreshold.js'
import type { GrowthState } from '../types/index.js'

function makeState(daysUntil: number): GrowthState {
  return {
    childId: 'c1',
    userId: 'u1',
    birthWeight: 3200,
    birthHeight: 50,
    measurements: [],
    prediction: { nextSize: 'G', daysUntil },
  }
}

describe('checkThreshold', () => {
  it('returns shouldNotify: true when daysUntil < 60', () => {
    const result = checkThreshold(makeState(30))
    expect(result.shouldNotify).toBe(true)
  })

  it('returns shouldNotify: true when daysUntil === 0', () => {
    const result = checkThreshold(makeState(0))
    expect(result.shouldNotify).toBe(true)
  })

  it('returns shouldNotify: false when daysUntil === 60', () => {
    const result = checkThreshold(makeState(60))
    expect(result.shouldNotify).toBe(false)
  })

  it('returns shouldNotify: false when daysUntil > 60', () => {
    const result = checkThreshold(makeState(90))
    expect(result.shouldNotify).toBe(false)
  })

  it('returns shouldNotify: false when daysUntil === 999 (insufficient data)', () => {
    const result = checkThreshold(makeState(999))
    expect(result.shouldNotify).toBe(false)
  })

  it('returns shouldNotify: false when prediction is undefined', () => {
    const state: GrowthState = {
      childId: 'c1', userId: 'u1', birthWeight: 3200, birthHeight: 50, measurements: [],
    }
    const result = checkThreshold(state)
    expect(result.shouldNotify).toBe(false)
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- checkThreshold`
Expected: FAIL

- [ ] **Step 3: Implementar `src/nodes/checkThreshold.ts`**

```ts
import type { GrowthState } from '../types/index.js'

const THRESHOLD_DAYS = 60

export function checkThreshold(state: GrowthState): { shouldNotify: boolean } {
  const daysUntil = state.prediction?.daysUntil
  if (daysUntil === undefined) return { shouldNotify: false }
  return { shouldNotify: daysUntil < THRESHOLD_DAYS }
}
```

- [ ] **Step 4: Atualizar GrowthState para incluir `shouldNotify`**

Edite `apps/agents/src/types/index.ts` — adicione `shouldNotify?: boolean` à interface `GrowthState`:

```ts
export interface GrowthState {
  childId: string
  userId: string
  birthWeight: number
  birthHeight: number
  measurements: Measurement[]
  prediction?: GrowthPrediction
  weightSlopeGPerDay?: number
  heightSlopeCmPerDay?: number
  shouldNotify?: boolean   // ← adicionar
}
```

- [ ] **Step 5: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- checkThreshold`
Expected: PASS (6 tests)

- [ ] **Step 6: Commit**

```bash
git add apps/agents/src/nodes/checkThreshold.ts apps/agents/src/nodes/checkThreshold.test.ts apps/agents/src/types/index.ts
git commit -m "feat(agents): add checkThreshold node (60-day window)"
```

---

## Task 13: Nó `emitNotification`

**Files:**
- Create: `apps/agents/src/nodes/emitNotification.ts`
- Create: `apps/agents/src/nodes/emitNotification.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/nodes/emitNotification.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest'
import { makeEmitNotification } from './emitNotification.js'
import type { GrowthState } from '../types/index.js'

describe('emitNotification', () => {
  it('calls ApiClient.createNotification with correct payload', async () => {
    const mockCreate = vi.fn().mockResolvedValue(undefined)
    const mockApiClient = { createNotification: mockCreate } as any

    const state: GrowthState = {
      childId: 'c1',
      userId: 'u1',
      birthWeight: 3200,
      birthHeight: 50,
      measurements: [],
      prediction: { nextSize: 'G', daysUntil: 30 },
    }

    const emitNotification = makeEmitNotification(mockApiClient)
    await emitNotification(state)

    expect(mockCreate).toHaveBeenCalledOnce()
    const [params] = mockCreate.mock.calls[0] as [Parameters<typeof mockCreate>[0]]
    expect(params.userId).toBe('u1')
    expect(params.type).toBe('growth_prediction')
    expect(params.metadata).toMatchObject({ nextSize: 'G', daysUntil: 30 })
    expect(params.title).toBeTruthy()
    expect(params.body).toBeTruthy()
  })

  it('does not call createNotification when prediction is undefined', async () => {
    const mockCreate = vi.fn()
    const mockApiClient = { createNotification: mockCreate } as any

    const state: GrowthState = {
      childId: 'c1',
      userId: 'u1',
      birthWeight: 3200,
      birthHeight: 50,
      measurements: [],
    }

    const emitNotification = makeEmitNotification(mockApiClient)
    await emitNotification(state)

    expect(mockCreate).not.toHaveBeenCalled()
  })

  it('includes nextSize in the notification title', async () => {
    const mockCreate = vi.fn().mockResolvedValue(undefined)
    const mockApiClient = { createNotification: mockCreate } as any

    const state: GrowthState = {
      childId: 'c1',
      userId: 'u1',
      birthWeight: 3200,
      birthHeight: 50,
      measurements: [],
      prediction: { nextSize: 'GG', daysUntil: 45 },
    }

    const emitNotification = makeEmitNotification(mockApiClient)
    await emitNotification(state)

    const [params] = mockCreate.mock.calls[0] as [Parameters<typeof mockCreate>[0]]
    expect(params.title).toContain('GG')
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- emitNotification`
Expected: FAIL

- [ ] **Step 3: Implementar `src/nodes/emitNotification.ts`**

```ts
import type { ApiClient } from '../api-client/ApiClient.js'
import type { GrowthState } from '../types/index.js'

export function makeEmitNotification(apiClient: ApiClient) {
  return async function emitNotification(state: GrowthState): Promise<void> {
    if (!state.prediction) return

    const { nextSize, daysUntil } = state.prediction

    await apiClient.createNotification({
      userId: state.userId,
      type: 'growth_prediction',
      title: `Prepare o tamanho ${nextSize}!`,
      body:
        daysUntil === 0
          ? `Sua criança já pode estar pronta para o tamanho ${nextSize}.`
          : `Em aproximadamente ${daysUntil} dias sua criança precisará do tamanho ${nextSize}.`,
      metadata: {
        childId: state.childId,
        nextSize,
        daysUntil,
      },
    })
  }
}
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- emitNotification`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/nodes/emitNotification.ts apps/agents/src/nodes/emitNotification.test.ts
git commit -m "feat(agents): add emitNotification node"
```

---

## Task 14: Growth graph completo (`src/graphs/growth.graph.ts`)

**Files:**
- Create: `apps/agents/src/graphs/growth.graph.ts`
- Create: `apps/agents/src/graphs/growth.graph.test.ts`

- [ ] **Step 1: Escrever o teste que falha**

Crie `apps/agents/src/graphs/growth.graph.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest'
import { makeGrowthGraph } from './growth.graph.js'
import type { GrowthState } from '../types/index.js'

const mockApiClient = {
  createNotification: vi.fn().mockResolvedValue(undefined),
}

function makeState(daysAgoOffset: number[] = [90, 60, 30], weights: number[] = [5000, 6000, 7000]): GrowthState {
  const now = new Date('2025-06-10')
  return {
    childId: 'c1',
    userId: 'u1',
    birthWeight: 3200,
    birthHeight: 50,
    measurements: daysAgoOffset.map((daysAgo, i) => {
      const d = new Date(now)
      d.setDate(d.getDate() - daysAgo)
      return {
        recordedAt: d.toISOString(),
        weightG: weights[i] ?? 5000,
        heightCm: 58 + i * 4,
        clothingSize: i === 0 ? 'P' : 'M',
      }
    }),
  }
}

describe('growth.graph', () => {
  it('emits notification when days_until < 60', async () => {
    mockApiClient.createNotification.mockClear()

    // Fast grower: 2000g/month = ~66g/day → will outgrow M (7kg threshold) very quickly
    const state = makeState([90, 60, 30], [4000, 6000, 8000])
    const graph = makeGrowthGraph(mockApiClient as any)
    const result = await graph.invoke(state)

    // With 8000g current and 66g/day slope, already past M (7000g) threshold → daysUntil = 0 → notify
    expect(mockApiClient.createNotification).toHaveBeenCalled()
    expect(result.prediction).toBeDefined()
  })

  it('does NOT emit notification when days_until >= 60', async () => {
    mockApiClient.createNotification.mockClear()

    // Slow grower: gains ~10g/day
    const state = makeState([90, 60, 30], [5000, 5300, 5600])
    const graph = makeGrowthGraph(mockApiClient as any)
    await graph.invoke(state)

    expect(mockApiClient.createNotification).not.toHaveBeenCalled()
  })

  it('does NOT emit notification when fewer than 3 measurements', async () => {
    mockApiClient.createNotification.mockClear()

    const state: GrowthState = {
      childId: 'c1',
      userId: 'u1',
      birthWeight: 3200,
      birthHeight: 50,
      measurements: [
        { recordedAt: '2025-06-01T00:00:00Z', weightG: 7000, heightCm: 66, clothingSize: 'M' },
      ],
    }
    const graph = makeGrowthGraph(mockApiClient as any)
    await graph.invoke(state)

    expect(mockApiClient.createNotification).not.toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Rodar para confirmar que falha**

Comando: `cd apps/agents && yarn test --run -- growth.graph`
Expected: FAIL

- [ ] **Step 3: Implementar `src/graphs/growth.graph.ts`**

```ts
import { StateGraph, Annotation, END, START } from '@langchain/langgraph'
import type { ApiClient } from '../api-client/ApiClient.js'
import type { GrowthPrediction, GrowthState, Measurement } from '../types/index.js'
import { analyzeCurve } from '../nodes/analyzeCurve.js'
import { predictSize } from '../nodes/predictSize.js'
import { checkThreshold } from '../nodes/checkThreshold.js'
import { makeEmitNotification } from '../nodes/emitNotification.js'

const GrowthAnnotation = Annotation.Root({
  childId: Annotation<string>(),
  userId: Annotation<string>(),
  birthWeight: Annotation<number>(),
  birthHeight: Annotation<number>(),
  measurements: Annotation<Measurement[]>(),
  prediction: Annotation<GrowthPrediction | undefined>({
    reducer: (_, next) => next,
    default: () => undefined,
  }),
  weightSlopeGPerDay: Annotation<number | undefined>({
    reducer: (_, next) => next,
    default: () => undefined,
  }),
  heightSlopeCmPerDay: Annotation<number | undefined>({
    reducer: (_, next) => next,
    default: () => undefined,
  }),
  shouldNotify: Annotation<boolean | undefined>({
    reducer: (_, next) => next,
    default: () => undefined,
  }),
})

// Routing function after checkThreshold
function routeAfterCheck(
  state: typeof GrowthAnnotation.State,
): 'emitNotification' | typeof END {
  return state.shouldNotify ? 'emitNotification' : END
}

export function makeGrowthGraph(apiClient: ApiClient) {
  const emitNotification = makeEmitNotification(apiClient)

  const graph = new StateGraph(GrowthAnnotation)
    .addNode('analyzeCurve', (state: GrowthState) => analyzeCurve(state))
    .addNode('predictSize', (state: GrowthState) => predictSize(state))
    .addNode('checkThreshold', (state: GrowthState) => checkThreshold(state))
    .addNode('emitNotification', async (state: GrowthState) => {
      await emitNotification(state)
      return {}
    })
    .addEdge(START, 'analyzeCurve')
    .addEdge('analyzeCurve', 'predictSize')
    .addEdge('predictSize', 'checkThreshold')
    .addConditionalEdges('checkThreshold', routeAfterCheck, {
      emitNotification: 'emitNotification',
      [END]: END,
    })
    .addEdge('emitNotification', END)

  return graph.compile()
}
```

- [ ] **Step 4: Rodar para confirmar que passa**

Comando: `cd apps/agents && yarn test --run -- growth.graph`
Expected: PASS (3 tests)

- [ ] **Step 5: Commit**

```bash
git add apps/agents/src/graphs/growth.graph.ts apps/agents/src/graphs/growth.graph.test.ts
git commit -m "feat(agents): add growth LangGraph with conditional notification routing"
```

---

## Task 15: gRPC Server (`src/grpc/server.ts` + atualizar `src/index.ts`)

**Files:**
- Create: `apps/agents/src/grpc/server.ts`
- Edit: `apps/agents/src/index.ts`

- [ ] **Step 1: Criar `src/grpc/server.ts`**

```ts
import * as grpc from '@grpc/grpc-js'
import type { ApiClient } from '../api-client/ApiClient.js'
import { makeChatGraph } from '../graphs/chat.graph.js'
import { makeGrowthGraph } from '../graphs/growth.graph.js'
import type { ChatState, GrowthState, Measurement } from '../types/index.js'

/**
 * Builds the gRPC service implementation.
 * Takes apiClient as a parameter so graphs are wired at server-start time.
 */
export function buildAgentServiceImpl(apiClient: ApiClient) {
  const chatGraph = makeChatGraph(apiClient)
  const growthGraph = makeGrowthGraph(apiClient)

  return {
    /**
     * server-streaming RPC: Chat
     * Runs the chat graph then writes each AgentChunk as a ChatChunk proto,
     * ending the stream with call.end().
     */
    Chat: async (call: grpc.ServerWritableStream<any, any>) => {
      const req = call.request

      const context = req.context ?? {}
      const lastMeasurement = context.last_measurement ?? {}

      const initialState: ChatState = {
        userId: req.user_id ?? '',
        childId: req.child_id ?? '',
        message: req.message ?? '',
        childContext: {
          name: context.name ?? '',
          birthDate: context.birth_date ?? '',
          currentSize: context.current_size ?? '',
          lastMeasurement: {
            recordedAt: lastMeasurement.recorded_at ?? '',
            weightG: lastMeasurement.weight_g ?? 0,
            heightCm: lastMeasurement.height_cm ?? 0,
            clothingSize: lastMeasurement.clothing_size ?? '',
          },
        },
        items: [],
        response: [],
      }

      try {
        const result = await chatGraph.invoke(initialState)

        for (const chunk of result.response) {
          if (chunk.type === 'text') {
            call.write({ type: 'text', content: chunk.content })
          } else {
            // component chunk — serialize props as JSON string
            call.write({
              type: 'component',
              content: JSON.stringify({ component: chunk.component, props: chunk.props }),
            })
          }
        }
      } catch (err) {
        console.error('[Chat] graph error:', err)
        call.write({ type: 'text', content: 'Desculpe, ocorreu um erro ao processar sua mensagem.' })
      } finally {
        call.end()
      }
    },

    /**
     * unary RPC: PredictGrowth
     * Runs the growth graph and returns the prediction (or a safe default).
     */
    PredictGrowth: async (
      call: grpc.ServerUnaryCall<any, any>,
      callback: grpc.sendUnaryData<any>,
    ) => {
      const req = call.request

      const measurements: Measurement[] = (req.measurements ?? []).map((m: any) => ({
        recordedAt: m.recorded_at ?? '',
        weightG: m.weight_g ?? 0,
        heightCm: m.height_cm ?? 0,
        clothingSize: m.clothing_size ?? '',
      }))

      const initialState: GrowthState = {
        userId: req.user_id ?? '',
        childId: req.child_id ?? '',
        birthWeight: req.birth_weight ?? 0,
        birthHeight: req.birth_height ?? 0,
        measurements,
      }

      try {
        const result = await growthGraph.invoke(initialState)
        callback(null, {
          next_size: result.prediction?.nextSize ?? 'M',
          days_until: result.prediction?.daysUntil ?? 999,
        })
      } catch (err) {
        console.error('[PredictGrowth] graph error:', err)
        callback({
          code: grpc.status.INTERNAL,
          message: 'Internal error during growth prediction',
        } as grpc.ServiceError)
      }
    },
  }
}
```

- [ ] **Step 2: Atualizar `src/index.ts` para usar o novo server**

Substitua o conteúdo de `apps/agents/src/index.ts`:

```ts
import * as grpc from '@grpc/grpc-js'
import * as protoLoader from '@grpc/proto-loader'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ApiClient } from './api-client/ApiClient.js'
import { buildAgentServiceImpl } from './grpc/server.js'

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

// Wire dependencies
const apiClient = new ApiClient(
  process.env['INTERNAL_API_URL'] ?? 'http://localhost:4000',
  process.env['INTERNAL_API_KEY'] ?? '',
)

const serviceImpl = buildAgentServiceImpl(apiClient)

const server = new grpc.Server()
server.addService(AgentService.service, serviceImpl)

const port = process.env['GRPC_PORT'] ?? '50051'
server.bindAsync(
  `0.0.0.0:${port}`,
  grpc.ServerCredentials.createInsecure(),
  (err) => {
    if (err) {
      console.error('Failed to bind gRPC server:', err)
      process.exit(1)
    }
    console.log(`gRPC server listening on port ${port}`)
  },
)
```

- [ ] **Step 3: Verificar TypeScript compila sem erros**

Comando: `cd apps/agents && yarn tsc --noEmit`
Expected: sem erros

- [ ] **Step 4: Commit**

```bash
git add apps/agents/src/grpc/server.ts apps/agents/src/index.ts
git commit -m "feat(agents): replace gRPC stub with full server wired to graphs"
```

---

## Task 16: Smoke test gRPC

**Objetivo:** Confirmar que o servidor gRPC inicia e responde a chamadas reais (usando `grpc_cli` ou um script Node simples).

**Files:**
- Create: `apps/agents/scripts/smoke-test.ts` (descartável, não é commitado em prod)

- [ ] **Step 1: Criar script de smoke test**

Crie `apps/agents/scripts/smoke-test.ts`:

```ts
/**
 * Smoke test — run manually against a running gRPC server.
 * Usage: GRPC_PORT=50051 tsx apps/agents/scripts/smoke-test.ts
 *
 * Requires: server running (yarn dev in apps/agents)
 * Does NOT require a real Anthropic key — stub responses are enough.
 */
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

const port = process.env['GRPC_PORT'] ?? '50051'
const client = new AgentService(`localhost:${port}`, grpc.credentials.createInsecure())

// ── Test 1: Chat RPC ────────────────────────────────────────────────
console.log('\n── Chat RPC ──')
const chatCall = client.Chat({
  user_id: 'smoke-user',
  child_id: 'smoke-child',
  message: 'quero ver bodies tamanho M',
  context: {
    name: 'Sofia',
    birth_date: '2024-01-01',
    current_size: 'M',
    last_measurement: {
      recorded_at: '2025-06-01T00:00:00Z',
      weight_g: 8500,
      height_cm: 68,
      clothing_size: 'M',
    },
    history: [],
  },
})

chatCall.on('data', (chunk: { type: string; content: string }) => {
  console.log('ChatChunk:', JSON.stringify(chunk))
})

chatCall.on('error', (err: Error) => {
  console.error('Chat error:', err.message)
})

chatCall.on('end', () => {
  console.log('Chat stream ended.')

  // ── Test 2: PredictGrowth RPC ──────────────────────────────────────
  console.log('\n── PredictGrowth RPC ──')
  client.PredictGrowth(
    {
      user_id: 'smoke-user',
      child_id: 'smoke-child',
      birth_weight: 3200,
      birth_height: 50,
      measurements: [
        { recorded_at: '2025-03-10T00:00:00Z', weight_g: 5000, height_cm: 58, clothing_size: 'P' },
        { recorded_at: '2025-04-10T00:00:00Z', weight_g: 6000, height_cm: 62, clothing_size: 'M' },
        { recorded_at: '2025-05-10T00:00:00Z', weight_g: 7000, height_cm: 66, clothing_size: 'M' },
      ],
    },
    (err: Error | null, response: { next_size: string; days_until: number }) => {
      if (err) {
        console.error('PredictGrowth error:', err.message)
      } else {
        console.log('GrowthPrediction:', JSON.stringify(response))
        console.log('\n✓ Smoke test complete.')
      }
      process.exit(0)
    },
  )
})
```

- [ ] **Step 2: Iniciar o servidor em background**

Comando: `cd apps/agents && yarn dev &`
Expected: `gRPC server listening on port 50051`

**Nota:** Para este smoke test funcionar sem `ANTHROPIC_API_KEY` real, o servidor vai retornar erro no nó `interpretIntent`. Isso é esperado — o smoke test valida que o servidor responde, não que o LLM funciona. Para um smoke test completo, configure `ANTHROPIC_API_KEY` com uma chave válida.

- [ ] **Step 3: Rodar o smoke test**

Comando: `cd apps/agents && tsx scripts/smoke-test.ts`
Expected (com chave real):
```
── Chat RPC ──
ChatChunk: {"type":"text","content":"..."}   (ou component)
Chat stream ended.

── PredictGrowth RPC ──
GrowthPrediction: {"next_size":"G","days_until":XX}

✓ Smoke test complete.
```

Expected (sem chave real — modo degradado):
```
── Chat RPC ──
ChatChunk: {"type":"text","content":"Desculpe, ocorreu um erro ao processar sua mensagem."}
Chat stream ended.

── PredictGrowth RPC ──
GrowthPrediction: {"next_size":"G","days_until":XX}  ← growth graph não usa LLM, funciona sempre

✓ Smoke test complete.
```

- [ ] **Step 4: Rodar todos os testes unitários**

Comando: `cd apps/agents && yarn test --run`
Expected: PASS — todos os testes unitários das Tasks 2–14 passam

- [ ] **Step 5: Commit**

```bash
git add apps/agents/scripts/smoke-test.ts
git commit -m "chore(agents): add gRPC smoke test script"
```

---

## Checklist de Cobertura

### Tipos e Contratos
- [x] `ChatState` com todos os campos da spec seção 8.4
- [x] `GrowthState` com slope fields adicionais para pipeline de nodes
- [x] `AgentChunk` discriminated union (`text` | `component`)
- [x] `IntentResult` e `GrowthPrediction` tipados
- [x] `CLOTHING_SIZES` tuple para garantir ordem correta

### ApiClient
- [x] `GET /internal/items?size=&category=&gender=` com query params opcionais
- [x] `POST /internal/notifications` com payload snake_case
- [x] Header `X-Internal-Key` em todas as chamadas
- [x] URL base de `INTERNAL_API_URL` env var
- [x] Erros HTTP lançam exceção descritiva

### Chat Graph (Reativo)
- [x] `interpretIntent` — LLM extrai intent com `withStructuredOutput` + zod
- [x] `fetchItems` — delega ao `ApiClient.getItems`
- [x] `rankItems` — determinístico, tamanho exato primeiro, stable sort
- [x] `formatResponse` — `bindTools` com `render_component`, retorna `AgentChunk[]`
- [x] Fallback: `intent.recognized === false` pula fetchItems + rankItems
- [x] Flow: `START → interpretIntent → (fetchItems → rankItems)? → formatResponse → END`

### Growth Graph (Proativo)
- [x] `analyzeCurve` — regressão linear OLS sobre `weight_g` vs dias
- [x] `predictSize` — threshold por tamanho, `daysUntil: 999` quando < 3 medições
- [x] `checkThreshold` — janela de 60 dias
- [x] `emitNotification` — `POST /internal/notifications` com `userId` do `GrowthRequest`
- [x] Flow: `START → analyzeCurve → predictSize → checkThreshold → (emitNotification | END)`

### gRPC Server
- [x] `Chat` como server-streaming RPC (`call.write` + `call.end`)
- [x] `PredictGrowth` como unary RPC com `callback`
- [x] Stream termina por EOF — sem chunk `done`
- [x] Mapeamento `snake_case` proto → `camelCase` TypeScript
- [x] `component` chunk serializa `{ component, props }` como JSON string no campo `content`
- [x] Error handling: erros do grafo geram texto de fallback ou `INTERNAL` status code

### Ambiente e Config
- [x] `ANTHROPIC_API_KEY`, `INTERNAL_API_URL`, `INTERNAL_API_KEY`, `GRPC_PORT` lidos de env vars
- [x] Modelo `claude-haiku-4-5-20251001` para `interpretIntent` (menor custo)
- [x] Modelo `claude-sonnet-4-6` para `formatResponse` (melhor qualidade para tool calling)

### Testes
- [x] Vitest configurado com `globals: true` e `environment: node`
- [x] Todos os nós têm testes unitários com LLM/ApiClient mockados
- [x] Grafos têm testes de integração com nodes LLM mockados
- [x] Smoke test manual para validação end-to-end com servidor real
