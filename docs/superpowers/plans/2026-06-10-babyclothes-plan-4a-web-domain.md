# BabyClothes — Plan 4a: Web `apps/web` — Domain + Application + Infrastructure

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar as 3 camadas headless (domain, application, infrastructure) do frontend — sem Svelte, testáveis com vitest puro.
**Architecture:** DDD em camadas: domain (puro TS) → application (use cases) → infrastructure (HTTP/SSE). Zero framework deps no domain.
**Tech Stack:** TypeScript 5, Zod, vitest, jsdom
**Prerequisite:** Plan 0 completo
**Continua em:** Plan 4b (presentation layer + routes + Playwright)

---

## File Map

```
apps/web/
├── vitest.config.ts
├── src/
│   ├── test-setup.ts
│   └── lib/
│       ├── domain/
│       │   ├── auth/
│       │   │   ├── entities/
│       │   │   │   └── Session.ts
│       │   │   └── repositories/
│       │   │       └── IAuthRepository.ts
│       │   ├── child/
│       │   │   ├── entities/
│       │   │   │   ├── Child.ts
│       │   │   │   └── GrowthRecord.ts
│       │   │   ├── value-objects/
│       │   │   │   └── ClothingSize.ts
│       │   │   ├── repositories/
│       │   │   │   └── IChildRepository.ts
│       │   │   └── schemas.ts
│       │   ├── item/
│       │   │   ├── entities/
│       │   │   │   └── Item.ts
│       │   │   ├── value-objects/
│       │   │   │   └── Condition.ts
│       │   │   ├── repositories/
│       │   │   │   └── IItemRepository.ts
│       │   │   └── schemas.ts
│       │   ├── catalog/
│       │   │   ├── value-objects/
│       │   │   │   └── Filter.ts
│       │   │   └── repositories/
│       │   │       └── ICatalogRepository.ts
│       │   ├── chat/
│       │   │   ├── entities/
│       │   │   │   └── Message.ts
│       │   │   ├── value-objects/
│       │   │   │   └── AgentResponse.ts
│       │   │   └── repositories/
│       │   │       └── IChatRepository.ts
│       │   └── notification/
│       │       ├── entities/
│       │       │   └── Notification.ts
│       │       └── repositories/
│       │           └── INotificationRepository.ts
│       ├── application/
│       │   ├── auth/
│       │   │   ├── LoginWithGoogle.ts
│       │   │   └── Logout.ts
│       │   ├── catalog/
│       │   │   └── FetchCatalog.ts
│       │   ├── item/
│       │   │   ├── CreateItem.ts
│       │   │   └── FetchItem.ts
│       │   ├── child/
│       │   │   ├── RegisterChild.ts
│       │   │   ├── AddMeasurement.ts
│       │   │   └── ComputeGrowthCurve.ts
│       │   ├── chat/
│       │   │   └── SendChatMessage.ts
│       │   └── notification/
│       │       └── MarkNotificationAsRead.ts
│       └── infrastructure/
│           ├── http/
│           │   ├── HttpAuthRepository.ts
│           │   ├── HttpItemRepository.ts
│           │   ├── HttpCatalogRepository.ts
│           │   ├── HttpChildRepository.ts
│           │   └── HttpNotificationRepository.ts
│           └── sse/
│               ├── SseChatRepository.ts
│               └── SseNotificationRepository.ts
```

---

## Task 1: Setup vitest + tsconfig paths

**Files:**
- Create: `apps/web/vitest.config.ts`
- Create: `apps/web/src/test-setup.ts`

- [ ] Step 1: Criar `apps/web/vitest.config.ts`

```ts
import { defineConfig } from 'vitest/config'
import { resolve } from 'node:path'

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    globals: true,
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      $lib: resolve(__dirname, './src/lib'),
    },
  },
})
```

- [ ] Step 2: Criar `apps/web/src/test-setup.ts`

```ts
// Polyfills e configurações globais para os testes
// jsdom não expõe TextDecoder/TextEncoder globalmente em todos os ambientes
import { TextDecoder, TextEncoder } from 'node:util'

Object.assign(global, { TextDecoder, TextEncoder })
```

- [ ] Step 3: Verificar que vitest está nas devDependencies do `apps/web/package.json`

O Plan 0 já incluiu `"vitest": "^2.1.0"` nas devDependencies. Verificar se `jsdom` também está presente:

```bash
yarn workspace @babyclothes/web add -D @vitest/coverage-v8 jsdom
```

- [ ] Step 4: Smoke test — criar `apps/web/src/lib/domain/smoke.test.ts` temporário e rodar

```ts
// apps/web/src/lib/domain/smoke.test.ts
import { describe, it, expect } from 'vitest'

describe('vitest setup', () => {
  it('runs in jsdom', () => {
    expect(typeof window).toBe('object')
  })
})
```

Comando: `yarn workspace @babyclothes/web test --run`

Resultado esperado: `1 passed`

- [ ] Step 5: Remover o arquivo de smoke test e commitar

```bash
rm apps/web/src/lib/domain/smoke.test.ts
git add apps/web/vitest.config.ts apps/web/src/test-setup.ts apps/web/package.json yarn.lock
git commit -m "chore(web): setup vitest with jsdom environment"
```

---

## Task 2: Value Objects (com testes vitest)

**Files:**
- Create: `apps/web/src/lib/domain/child/value-objects/ClothingSize.ts`
- Create: `apps/web/src/lib/domain/child/value-objects/ClothingSize.test.ts`
- Create: `apps/web/src/lib/domain/item/value-objects/Condition.ts`
- Create: `apps/web/src/lib/domain/item/value-objects/Condition.test.ts`
- Create: `apps/web/src/lib/domain/catalog/value-objects/Filter.ts`
- Create: `apps/web/src/lib/domain/chat/value-objects/AgentResponse.ts`

### 2.1 — ClothingSize

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/domain/child/value-objects/ClothingSize.test.ts
import { describe, it, expect } from 'vitest'
import { ClothingSize } from './ClothingSize'

describe('ClothingSize', () => {
  const validSizes = ['RN', 'P', 'M', 'G', 'GG', '1', '2', '3', '4', '6', '8']

  it.each(validSizes)('accepts valid size %s', (size) => {
    const cs = new ClothingSize(size)
    expect(cs.value).toBe(size)
    expect(cs.validate()).toBe(true)
  })

  it('throws on invalid size', () => {
    expect(() => new ClothingSize('XL')).toThrow('Invalid clothing size: XL')
    expect(() => new ClothingSize('')).toThrow()
    expect(() => new ClothingSize('5')).toThrow('Invalid clothing size: 5')
  })

  it('next() returns the next size in sequence', () => {
    expect(new ClothingSize('RN').next().value).toBe('P')
    expect(new ClothingSize('P').next().value).toBe('M')
    expect(new ClothingSize('M').next().value).toBe('G')
    expect(new ClothingSize('GG').next().value).toBe('1')
    expect(new ClothingSize('8').next().value).toBe('8') // último — retorna a si mesmo
  })

  it('is immutable — same value equals same value', () => {
    const a = new ClothingSize('M')
    const b = new ClothingSize('M')
    expect(a.value).toBe(b.value)
  })
})
```

- [ ] Step 2: Rodar → FAIL

Comando: `yarn workspace @babyclothes/web test --run ClothingSize`

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/domain/child/value-objects/ClothingSize.ts
const VALID_SIZES = ['RN', 'P', 'M', 'G', 'GG', '1', '2', '3', '4', '6', '8'] as const
type ValidSize = typeof VALID_SIZES[number]

export class ClothingSize {
  readonly value: string

  constructor(value: string) {
    if (!(VALID_SIZES as readonly string[]).includes(value)) {
      throw new Error(`Invalid clothing size: ${value}`)
    }
    this.value = value
  }

  validate(): boolean {
    return (VALID_SIZES as readonly string[]).includes(this.value)
  }

  next(): ClothingSize {
    const idx = VALID_SIZES.indexOf(this.value as ValidSize)
    const nextIdx = Math.min(idx + 1, VALID_SIZES.length - 1)
    return new ClothingSize(VALID_SIZES[nextIdx])
  }
}
```

- [ ] Step 4: Rodar → PASS

Comando: `yarn workspace @babyclothes/web test --run ClothingSize`

- [ ] Step 5: Commit parcial (aguarda task completa)

### 2.2 — Condition

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/domain/item/value-objects/Condition.test.ts
import { describe, it, expect } from 'vitest'
import { Condition } from './Condition'

describe('Condition', () => {
  it('accepts new', () => {
    expect(new Condition('new').value).toBe('new')
  })

  it('accepts like_new', () => {
    expect(new Condition('like_new').value).toBe('like_new')
  })

  it('accepts used', () => {
    expect(new Condition('used').value).toBe('used')
  })

  it('throws on invalid condition', () => {
    // @ts-expect-error — testando runtime
    expect(() => new Condition('broken')).toThrow('Invalid condition: broken')
  })
})
```

- [ ] Step 2: Rodar → FAIL

Comando: `yarn workspace @babyclothes/web test --run Condition`

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/domain/item/value-objects/Condition.ts
const VALID_CONDITIONS = ['new', 'like_new', 'used'] as const
export type ConditionValue = typeof VALID_CONDITIONS[number]

export class Condition {
  readonly value: ConditionValue

  constructor(value: string) {
    if (!(VALID_CONDITIONS as readonly string[]).includes(value)) {
      throw new Error(`Invalid condition: ${value}`)
    }
    this.value = value as ConditionValue
  }
}
```

- [ ] Step 4: Rodar → PASS

Comando: `yarn workspace @babyclothes/web test --run Condition`

### 2.3 — Filter (plain object, sem classe)

```ts
// apps/web/src/lib/domain/catalog/value-objects/Filter.ts
export type Filter = {
  size?: string
  category?: string
  gender?: string
  condition?: string
}
```

Sem testes necessários — é um tipo TypeScript puro sem lógica.

### 2.4 — AgentResponse (union type)

```ts
// apps/web/src/lib/domain/chat/value-objects/AgentResponse.ts
export type AgentResponse =
  | { type: 'text'; content: string }
  | { type: 'component'; component: string; props: Record<string, unknown> }
```

Sem testes necessários — é um tipo TypeScript puro sem lógica.

- [ ] Step 5: Commit

```bash
git add apps/web/src/lib/domain/
git commit -m "feat(web/domain): add ClothingSize, Condition, Filter, AgentResponse value objects"
```

---

## Task 3: Entidades (com testes)

**Files:**
- Create: `apps/web/src/lib/domain/auth/entities/Session.ts`
- Create: `apps/web/src/lib/domain/child/entities/Child.ts`
- Create: `apps/web/src/lib/domain/child/entities/GrowthRecord.ts`
- Create: `apps/web/src/lib/domain/item/entities/Item.ts`
- Create: `apps/web/src/lib/domain/chat/entities/Message.ts`
- Create: `apps/web/src/lib/domain/chat/entities/Message.test.ts`
- Create: `apps/web/src/lib/domain/notification/entities/Notification.ts`
- Create: `apps/web/src/lib/domain/notification/entities/Notification.test.ts`

### 3.1 — Session

```ts
// apps/web/src/lib/domain/auth/entities/Session.ts
export type Session = {
  userId: string
  email: string
  name: string
  avatarUrl: string
}
```

### 3.2 — Child

```ts
// apps/web/src/lib/domain/child/entities/Child.ts
export type Child = {
  id: string
  userId: string
  name: string
  birthDate: Date
  birthWeightG: number
  birthHeightCm: number
}
```

### 3.3 — GrowthRecord

```ts
// apps/web/src/lib/domain/child/entities/GrowthRecord.ts
export type GrowthRecord = {
  id: string
  childId: string
  recordedAt: Date
  weightG: number
  heightCm: number
  clothingSize: string
}
```

### 3.4 — Item

```ts
// apps/web/src/lib/domain/item/entities/Item.ts
export type ItemStatus = 'active' | 'sold' | 'paused'
export type ItemGender = 'male' | 'female' | 'unisex'

export type Item = {
  id: string
  sellerId: string
  title: string
  description: string
  category: string
  gender: ItemGender
  clothingSize: string
  condition: 'new' | 'like_new' | 'used'
  priceCents: number
  status: ItemStatus
  photoUrls: string[]
}
```

### 3.5 — Message (com teste)

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/domain/chat/entities/Message.test.ts
import { describe, it, expect } from 'vitest'
import type { Message } from './Message'
import type { AgentResponse } from '../value-objects/AgentResponse'

describe('Message', () => {
  it('represents a user text message', () => {
    const content: AgentResponse = { type: 'text', content: 'Olá' }
    const msg: Message = {
      id: 'msg-1',
      role: 'user',
      content,
      createdAt: new Date('2026-01-01T10:00:00Z'),
    }
    expect(msg.role).toBe('user')
    expect(msg.content.type).toBe('text')
  })

  it('represents an agent component message', () => {
    const content: AgentResponse = {
      type: 'component',
      component: 'Carousel',
      props: { items: [] },
    }
    const msg: Message = {
      id: 'msg-2',
      role: 'agent',
      content,
      createdAt: new Date(),
    }
    expect(msg.role).toBe('agent')
    expect(msg.content.type).toBe('component')
    if (msg.content.type === 'component') {
      expect(msg.content.component).toBe('Carousel')
    }
  })
})
```

- [ ] Step 2: Rodar → FAIL (arquivo não existe)

Comando: `yarn workspace @babyclothes/web test --run Message`

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/domain/chat/entities/Message.ts
import type { AgentResponse } from '../value-objects/AgentResponse'

export type Message = {
  id: string
  role: 'user' | 'agent'
  content: AgentResponse
  createdAt: Date
}
```

- [ ] Step 4: Rodar → PASS

### 3.6 — Notification (com teste)

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/domain/notification/entities/Notification.test.ts
import { describe, it, expect } from 'vitest'
import { createNotification } from './Notification'

describe('Notification', () => {
  it('isRead() returns false when readAt is undefined', () => {
    const n = createNotification({
      id: 'n-1',
      userId: 'u-1',
      type: 'growth_prediction',
      title: 'Sofia vai precisar de tamanho M em breve',
      body: 'Com base nas medidas recentes, estimamos troca de tamanho em ~30 dias.',
    })
    expect(n.isRead()).toBe(false)
  })

  it('isRead() returns true when readAt is set', () => {
    const n = createNotification({
      id: 'n-2',
      userId: 'u-1',
      type: 'new_match',
      title: 'Nova peça disponível',
      body: 'Encontramos um macacão tamanho M para Sofia.',
      readAt: new Date('2026-01-02T09:00:00Z'),
    })
    expect(n.isRead()).toBe(true)
  })

  it('accepts optional metadata', () => {
    const n = createNotification({
      id: 'n-3',
      userId: 'u-1',
      type: 'system',
      title: 'Bem-vinda!',
      body: 'Sua conta foi criada.',
      metadata: { source: 'onboarding' },
    })
    expect(n.metadata).toEqual({ source: 'onboarding' })
  })
})
```

- [ ] Step 2: Rodar → FAIL

Comando: `yarn workspace @babyclothes/web test --run Notification`

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/domain/notification/entities/Notification.ts
export type NotificationType = 'growth_prediction' | 'new_match' | 'system'

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  body: string
  metadata?: Record<string, unknown>
  readAt?: Date
  isRead(): boolean
}

type NotificationInput = Omit<Notification, 'isRead'>

export function createNotification(input: NotificationInput): Notification {
  return {
    ...input,
    isRead(): boolean {
      return this.readAt !== undefined
    },
  }
}
```

- [ ] Step 4: Rodar → PASS

Comando: `yarn workspace @babyclothes/web test --run Notification`

- [ ] Step 5: Commit

```bash
git add apps/web/src/lib/domain/
git commit -m "feat(web/domain): add entity types — Session, Child, GrowthRecord, Item, Message, Notification"
```

---

## Task 4: Interfaces de repositório (TypeScript puras, sem testes)

**Files:**
- Create: `apps/web/src/lib/domain/auth/repositories/IAuthRepository.ts`
- Create: `apps/web/src/lib/domain/item/repositories/IItemRepository.ts`
- Create: `apps/web/src/lib/domain/catalog/repositories/ICatalogRepository.ts`
- Create: `apps/web/src/lib/domain/child/repositories/IChildRepository.ts`
- Create: `apps/web/src/lib/domain/chat/repositories/IChatRepository.ts`
- Create: `apps/web/src/lib/domain/notification/repositories/INotificationRepository.ts`

- [ ] Step 1: Criar `IAuthRepository.ts`

```ts
// apps/web/src/lib/domain/auth/repositories/IAuthRepository.ts
import type { Session } from '../entities/Session'

export interface IAuthRepository {
  loginWithGoogle(code: string): Promise<Session>
  logout(): Promise<void>
  getSession(): Promise<Session | null>
}
```

- [ ] Step 2: Criar `IItemRepository.ts`

```ts
// apps/web/src/lib/domain/item/repositories/IItemRepository.ts
import type { Item } from '../entities/Item'

export type CreateItemInput = {
  title: string
  description: string
  category: string
  gender: 'male' | 'female' | 'unisex'
  clothingSize: string
  condition: 'new' | 'like_new' | 'used'
  priceCents: number
  photos: File[]
}

export interface IItemRepository {
  create(data: CreateItemInput): Promise<Item>
  findById(id: string): Promise<Item>
  delete(id: string): Promise<void>
}
```

- [ ] Step 3: Criar `ICatalogRepository.ts`

```ts
// apps/web/src/lib/domain/catalog/repositories/ICatalogRepository.ts
import type { Item } from '../../item/entities/Item'
import type { Filter } from '../value-objects/Filter'

export interface ICatalogRepository {
  fetch(filter: Filter): Promise<Item[]>
}
```

- [ ] Step 4: Criar `IChildRepository.ts`

```ts
// apps/web/src/lib/domain/child/repositories/IChildRepository.ts
import type { Child } from '../entities/Child'
import type { GrowthRecord } from '../entities/GrowthRecord'

export type CreateChildInput = {
  name: string
  birthDate: string // ISO 8601 date string (YYYY-MM-DD)
  birthWeightG: number
  birthHeightCm: number
}

export type MeasurementInput = {
  weightG: number
  heightCm: number
  clothingSize: string
  recordedAt?: string // ISO 8601, opcional — default: agora
}

export interface IChildRepository {
  create(data: CreateChildInput): Promise<Child>
  findAll(): Promise<Child[]>
  findById(id: string): Promise<Child>
  addMeasurement(childId: string, data: MeasurementInput): Promise<GrowthRecord>
}
```

- [ ] Step 5: Criar `IChatRepository.ts`

```ts
// apps/web/src/lib/domain/chat/repositories/IChatRepository.ts
import type { AgentResponse } from '../value-objects/AgentResponse'

export interface IChatRepository {
  sendMessage(
    userId: string,
    childId: string,
    message: string,
  ): AsyncIterable<AgentResponse>
}
```

- [ ] Step 6: Criar `INotificationRepository.ts`

```ts
// apps/web/src/lib/domain/notification/repositories/INotificationRepository.ts
import type { Notification } from '../entities/Notification'

export interface INotificationRepository {
  findAll(): Promise<Notification[]>
  markAsRead(id: string): Promise<void>
  subscribe(): AsyncIterable<Notification>
}
```

- [ ] Step 7: Commit

```bash
git add apps/web/src/lib/domain/
git commit -m "feat(web/domain): add repository interfaces for all bounded contexts"
```

---

## Task 5: Schemas Zod (no domain, com testes de validação)

**Files:**
- Create: `apps/web/src/lib/domain/item/schemas.ts`
- Create: `apps/web/src/lib/domain/item/schemas.test.ts`
- Create: `apps/web/src/lib/domain/child/schemas.ts`
- Create: `apps/web/src/lib/domain/child/schemas.test.ts`

### 5.1 — Item schemas

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/domain/item/schemas.test.ts
import { describe, it, expect } from 'vitest'
import { CreateItemInputSchema } from './schemas'

describe('CreateItemInputSchema', () => {
  const validInput = {
    title: 'Macacão manga longa azul',
    description: 'Usado poucas vezes, ótimo estado',
    category: 'macacao',
    gender: 'male',
    clothingSize: 'M',
    condition: 'like_new',
    priceCents: 3500,
  }

  it('accepts valid input', () => {
    const result = CreateItemInputSchema.safeParse(validInput)
    expect(result.success).toBe(true)
  })

  it('rejects invalid clothing size', () => {
    const result = CreateItemInputSchema.safeParse({ ...validInput, clothingSize: 'XL' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0].path).toContain('clothingSize')
    }
  })

  it('rejects negative price', () => {
    const result = CreateItemInputSchema.safeParse({ ...validInput, priceCents: -1 })
    expect(result.success).toBe(false)
  })

  it('rejects invalid condition', () => {
    const result = CreateItemInputSchema.safeParse({ ...validInput, condition: 'broken' })
    expect(result.success).toBe(false)
  })

  it('rejects invalid gender', () => {
    const result = CreateItemInputSchema.safeParse({ ...validInput, gender: 'other' })
    expect(result.success).toBe(false)
  })

  it('rejects empty title', () => {
    const result = CreateItemInputSchema.safeParse({ ...validInput, title: '' })
    expect(result.success).toBe(false)
  })
})
```

- [ ] Step 2: Rodar → FAIL

Comando: `yarn workspace @babyclothes/web test --run schemas`

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/domain/item/schemas.ts
import { z } from 'zod'

const VALID_SIZES = ['RN', 'P', 'M', 'G', 'GG', '1', '2', '3', '4', '6', '8'] as const

export const CreateItemInputSchema = z.object({
  title: z.string().min(1, 'Título é obrigatório').max(120),
  description: z.string().max(1000).optional().default(''),
  category: z.string().min(1, 'Categoria é obrigatória'),
  gender: z.enum(['male', 'female', 'unisex']),
  clothingSize: z.enum(VALID_SIZES, {
    errorMap: () => ({ message: `Tamanho inválido. Válidos: ${VALID_SIZES.join(', ')}` }),
  }),
  condition: z.enum(['new', 'like_new', 'used']),
  priceCents: z.number().int().min(0, 'Preço não pode ser negativo'),
})

export type CreateItemInput = z.infer<typeof CreateItemInputSchema>
```

- [ ] Step 4: Rodar → PASS

### 5.2 — Child schemas

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/domain/child/schemas.test.ts
import { describe, it, expect } from 'vitest'
import { CreateChildInputSchema, MeasurementInputSchema } from './schemas'

describe('CreateChildInputSchema', () => {
  const validChild = {
    name: 'Sofia',
    birthDate: '2024-03-15',
    birthWeightG: 3200,
    birthHeightCm: 49,
  }

  it('accepts valid child input', () => {
    const result = CreateChildInputSchema.safeParse(validChild)
    expect(result.success).toBe(true)
  })

  it('rejects empty name', () => {
    const result = CreateChildInputSchema.safeParse({ ...validChild, name: '' })
    expect(result.success).toBe(false)
  })

  it('rejects invalid date format', () => {
    const result = CreateChildInputSchema.safeParse({ ...validChild, birthDate: '15/03/2024' })
    expect(result.success).toBe(false)
  })

  it('rejects negative weight', () => {
    const result = CreateChildInputSchema.safeParse({ ...validChild, birthWeightG: -1 })
    expect(result.success).toBe(false)
  })
})

describe('MeasurementInputSchema', () => {
  const validMeasurement = {
    weightG: 7800,
    heightCm: 68,
    clothingSize: 'M',
  }

  it('accepts valid measurement', () => {
    const result = MeasurementInputSchema.safeParse(validMeasurement)
    expect(result.success).toBe(true)
  })

  it('accepts optional recordedAt in ISO format', () => {
    const result = MeasurementInputSchema.safeParse({
      ...validMeasurement,
      recordedAt: '2026-01-15T10:30:00Z',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid clothing size', () => {
    const result = MeasurementInputSchema.safeParse({ ...validMeasurement, clothingSize: 'XL' })
    expect(result.success).toBe(false)
  })
})
```

- [ ] Step 2: Rodar → FAIL

Comando: `yarn workspace @babyclothes/web test --run schemas`

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/domain/child/schemas.ts
import { z } from 'zod'

const VALID_SIZES = ['RN', 'P', 'M', 'G', 'GG', '1', '2', '3', '4', '6', '8'] as const

export const CreateChildInputSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(80),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD'),
  birthWeightG: z.number().int().min(0, 'Peso não pode ser negativo'),
  birthHeightCm: z.number().int().min(0, 'Altura não pode ser negativa'),
})

export const MeasurementInputSchema = z.object({
  weightG: z.number().int().min(0),
  heightCm: z.number().int().min(0),
  clothingSize: z.enum(VALID_SIZES),
  recordedAt: z.string().datetime({ offset: true }).optional(),
})

export type CreateChildInput = z.infer<typeof CreateChildInputSchema>
export type MeasurementInput = z.infer<typeof MeasurementInputSchema>
```

- [ ] Step 4: Rodar → PASS

Comando: `yarn workspace @babyclothes/web test --run schemas`

- [ ] Step 5: Commit

```bash
git add apps/web/src/lib/domain/
git commit -m "feat(web/domain): add Zod validation schemas for Item and Child"
```

---

## Task 6: Use Cases (com testes mockando repos via vi.fn())

**Files (um por use case + um arquivo de teste por use case):**
- Create: `apps/web/src/lib/application/auth/LoginWithGoogle.ts` + `.test.ts`
- Create: `apps/web/src/lib/application/auth/Logout.ts` + `.test.ts`
- Create: `apps/web/src/lib/application/catalog/FetchCatalog.ts` + `.test.ts`
- Create: `apps/web/src/lib/application/item/CreateItem.ts` + `.test.ts`
- Create: `apps/web/src/lib/application/item/FetchItem.ts` + `.test.ts`
- Create: `apps/web/src/lib/application/child/RegisterChild.ts` + `.test.ts`
- Create: `apps/web/src/lib/application/child/AddMeasurement.ts` + `.test.ts`
- Create: `apps/web/src/lib/application/child/ComputeGrowthCurve.ts` + `.test.ts`
- Create: `apps/web/src/lib/application/chat/SendChatMessage.ts` + `.test.ts`
- Create: `apps/web/src/lib/application/notification/MarkNotificationAsRead.ts` + `.test.ts`

### 6.1 — LoginWithGoogle

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/application/auth/LoginWithGoogle.test.ts
import { describe, it, expect, vi } from 'vitest'
import { LoginWithGoogle } from './LoginWithGoogle'
import type { IAuthRepository } from '$lib/domain/auth/repositories/IAuthRepository'
import type { Session } from '$lib/domain/auth/entities/Session'

describe('LoginWithGoogle', () => {
  const mockSession: Session = {
    userId: 'u-1',
    email: 'sofia@example.com',
    name: 'Sofia',
    avatarUrl: 'https://example.com/avatar.jpg',
  }

  it('delegates to auth repository and returns session', async () => {
    const auth: IAuthRepository = {
      loginWithGoogle: vi.fn().mockResolvedValue(mockSession),
      logout: vi.fn(),
      getSession: vi.fn(),
    }

    const useCase = new LoginWithGoogle(auth)
    const session = await useCase.execute('google-auth-code-abc')

    expect(auth.loginWithGoogle).toHaveBeenCalledWith('google-auth-code-abc')
    expect(session).toEqual(mockSession)
  })

  it('propagates error from repository', async () => {
    const auth: IAuthRepository = {
      loginWithGoogle: vi.fn().mockRejectedValue(new Error('Invalid code')),
      logout: vi.fn(),
      getSession: vi.fn(),
    }

    const useCase = new LoginWithGoogle(auth)
    await expect(useCase.execute('bad-code')).rejects.toThrow('Invalid code')
  })
})
```

- [ ] Step 2: Rodar → FAIL

Comando: `yarn workspace @babyclothes/web test --run LoginWithGoogle`

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/application/auth/LoginWithGoogle.ts
import type { IAuthRepository } from '$lib/domain/auth/repositories/IAuthRepository'
import type { Session } from '$lib/domain/auth/entities/Session'

export class LoginWithGoogle {
  constructor(private readonly auth: IAuthRepository) {}

  async execute(code: string): Promise<Session> {
    return this.auth.loginWithGoogle(code)
  }
}
```

- [ ] Step 4: Rodar → PASS

### 6.2 — Logout

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/application/auth/Logout.test.ts
import { describe, it, expect, vi } from 'vitest'
import { Logout } from './Logout'
import type { IAuthRepository } from '$lib/domain/auth/repositories/IAuthRepository'

describe('Logout', () => {
  it('calls auth.logout()', async () => {
    const auth: IAuthRepository = {
      loginWithGoogle: vi.fn(),
      logout: vi.fn().mockResolvedValue(undefined),
      getSession: vi.fn(),
    }

    const useCase = new Logout(auth)
    await useCase.execute()

    expect(auth.logout).toHaveBeenCalledOnce()
  })
})
```

- [ ] Step 2: Rodar → FAIL

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/application/auth/Logout.ts
import type { IAuthRepository } from '$lib/domain/auth/repositories/IAuthRepository'

export class Logout {
  constructor(private readonly auth: IAuthRepository) {}

  async execute(): Promise<void> {
    return this.auth.logout()
  }
}
```

- [ ] Step 4: Rodar → PASS

### 6.3 — FetchCatalog

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/application/catalog/FetchCatalog.test.ts
import { describe, it, expect, vi } from 'vitest'
import { FetchCatalog } from './FetchCatalog'
import type { ICatalogRepository } from '$lib/domain/catalog/repositories/ICatalogRepository'
import type { Item } from '$lib/domain/item/entities/Item'
import type { Filter } from '$lib/domain/catalog/value-objects/Filter'

describe('FetchCatalog', () => {
  const mockItems: Item[] = [
    {
      id: 'item-1',
      sellerId: 'u-2',
      title: 'Macacão',
      description: '',
      category: 'macacao',
      gender: 'female',
      clothingSize: 'M',
      condition: 'like_new',
      priceCents: 3500,
      status: 'active',
      photoUrls: [],
    },
  ]

  it('fetches items with the given filter', async () => {
    const catalog: ICatalogRepository = {
      fetch: vi.fn().mockResolvedValue(mockItems),
    }

    const useCase = new FetchCatalog(catalog)
    const filter: Filter = { size: 'M', gender: 'female' }
    const items = await useCase.execute(filter)

    expect(catalog.fetch).toHaveBeenCalledWith(filter)
    expect(items).toHaveLength(1)
    expect(items[0].id).toBe('item-1')
  })

  it('returns empty array when no items match', async () => {
    const catalog: ICatalogRepository = {
      fetch: vi.fn().mockResolvedValue([]),
    }

    const useCase = new FetchCatalog(catalog)
    const items = await useCase.execute({})

    expect(items).toEqual([])
  })
})
```

- [ ] Step 2: Rodar → FAIL

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/application/catalog/FetchCatalog.ts
import type { ICatalogRepository } from '$lib/domain/catalog/repositories/ICatalogRepository'
import type { Filter } from '$lib/domain/catalog/value-objects/Filter'
import type { Item } from '$lib/domain/item/entities/Item'

export class FetchCatalog {
  constructor(private readonly catalog: ICatalogRepository) {}

  async execute(filter: Filter): Promise<Item[]> {
    return this.catalog.fetch(filter)
  }
}
```

- [ ] Step 4: Rodar → PASS

### 6.4 — CreateItem

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/application/item/CreateItem.test.ts
import { describe, it, expect, vi } from 'vitest'
import { CreateItem } from './CreateItem'
import type { IItemRepository } from '$lib/domain/item/repositories/IItemRepository'
import type { Item } from '$lib/domain/item/entities/Item'

describe('CreateItem', () => {
  const mockItem: Item = {
    id: 'item-1',
    sellerId: 'u-1',
    title: 'Macacão manga longa azul',
    description: 'Usado poucas vezes',
    category: 'macacao',
    gender: 'male',
    clothingSize: 'M',
    condition: 'like_new',
    priceCents: 3500,
    status: 'active',
    photoUrls: ['https://example.com/photo1.jpg'],
  }

  const validInput = {
    title: 'Macacão manga longa azul',
    description: 'Usado poucas vezes',
    category: 'macacao',
    gender: 'male' as const,
    clothingSize: 'M' as const,
    condition: 'like_new' as const,
    priceCents: 3500,
    photos: [],
  }

  it('validates input and calls items.create()', async () => {
    const items: IItemRepository = {
      create: vi.fn().mockResolvedValue(mockItem),
      findById: vi.fn(),
      delete: vi.fn(),
    }

    const useCase = new CreateItem(items)
    const result = await useCase.execute(validInput)

    expect(items.create).toHaveBeenCalledOnce()
    expect(result.id).toBe('item-1')
  })

  it('throws ZodError for invalid input — invalid clothingSize', async () => {
    const items: IItemRepository = {
      create: vi.fn(),
      findById: vi.fn(),
      delete: vi.fn(),
    }

    const useCase = new CreateItem(items)
    // @ts-expect-error — testando validação runtime
    await expect(useCase.execute({ ...validInput, clothingSize: 'XL' })).rejects.toThrow()
    expect(items.create).not.toHaveBeenCalled()
  })

  it('throws ZodError for negative price', async () => {
    const items: IItemRepository = {
      create: vi.fn(),
      findById: vi.fn(),
      delete: vi.fn(),
    }

    const useCase = new CreateItem(items)
    await expect(useCase.execute({ ...validInput, priceCents: -1 })).rejects.toThrow()
    expect(items.create).not.toHaveBeenCalled()
  })
})
```

- [ ] Step 2: Rodar → FAIL

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/application/item/CreateItem.ts
import type { IItemRepository, CreateItemInput } from '$lib/domain/item/repositories/IItemRepository'
import { CreateItemInputSchema } from '$lib/domain/item/schemas'
import type { Item } from '$lib/domain/item/entities/Item'

export class CreateItem {
  constructor(private readonly items: IItemRepository) {}

  async execute(data: CreateItemInput): Promise<Item> {
    // Valida apenas os campos do schema (sem photos — são Files, não validados pelo Zod)
    CreateItemInputSchema.parse({
      title: data.title,
      description: data.description,
      category: data.category,
      gender: data.gender,
      clothingSize: data.clothingSize,
      condition: data.condition,
      priceCents: data.priceCents,
    })

    return this.items.create(data)
  }
}
```

- [ ] Step 4: Rodar → PASS

### 6.5 — FetchItem

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/application/item/FetchItem.test.ts
import { describe, it, expect, vi } from 'vitest'
import { FetchItem } from './FetchItem'
import type { IItemRepository } from '$lib/domain/item/repositories/IItemRepository'
import type { Item } from '$lib/domain/item/entities/Item'

describe('FetchItem', () => {
  const mockItem: Item = {
    id: 'item-42',
    sellerId: 'u-1',
    title: 'Body branco',
    description: '',
    category: 'body',
    gender: 'unisex',
    clothingSize: 'P',
    condition: 'new',
    priceCents: 2000,
    status: 'active',
    photoUrls: [],
  }

  it('returns item by id', async () => {
    const items: IItemRepository = {
      create: vi.fn(),
      findById: vi.fn().mockResolvedValue(mockItem),
      delete: vi.fn(),
    }

    const useCase = new FetchItem(items)
    const item = await useCase.execute('item-42')

    expect(items.findById).toHaveBeenCalledWith('item-42')
    expect(item.id).toBe('item-42')
  })
})
```

- [ ] Step 2: Rodar → FAIL

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/application/item/FetchItem.ts
import type { IItemRepository } from '$lib/domain/item/repositories/IItemRepository'
import type { Item } from '$lib/domain/item/entities/Item'

export class FetchItem {
  constructor(private readonly items: IItemRepository) {}

  async execute(id: string): Promise<Item> {
    return this.items.findById(id)
  }
}
```

- [ ] Step 4: Rodar → PASS

### 6.6 — RegisterChild

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/application/child/RegisterChild.test.ts
import { describe, it, expect, vi } from 'vitest'
import { RegisterChild } from './RegisterChild'
import type { IChildRepository } from '$lib/domain/child/repositories/IChildRepository'
import type { Child } from '$lib/domain/child/entities/Child'

describe('RegisterChild', () => {
  const mockChild: Child = {
    id: 'child-1',
    userId: 'u-1',
    name: 'Sofia',
    birthDate: new Date('2024-03-15'),
    birthWeightG: 3200,
    birthHeightCm: 49,
  }

  it('validates and creates a child', async () => {
    const children: IChildRepository = {
      create: vi.fn().mockResolvedValue(mockChild),
      findAll: vi.fn(),
      findById: vi.fn(),
      addMeasurement: vi.fn(),
    }

    const useCase = new RegisterChild(children)
    const result = await useCase.execute({
      name: 'Sofia',
      birthDate: '2024-03-15',
      birthWeightG: 3200,
      birthHeightCm: 49,
    })

    expect(children.create).toHaveBeenCalledOnce()
    expect(result.name).toBe('Sofia')
  })

  it('throws ZodError for empty name', async () => {
    const children: IChildRepository = {
      create: vi.fn(),
      findAll: vi.fn(),
      findById: vi.fn(),
      addMeasurement: vi.fn(),
    }

    const useCase = new RegisterChild(children)
    await expect(
      useCase.execute({ name: '', birthDate: '2024-03-15', birthWeightG: 3200, birthHeightCm: 49 }),
    ).rejects.toThrow()
    expect(children.create).not.toHaveBeenCalled()
  })
})
```

- [ ] Step 2: Rodar → FAIL

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/application/child/RegisterChild.ts
import type { IChildRepository, CreateChildInput } from '$lib/domain/child/repositories/IChildRepository'
import { CreateChildInputSchema } from '$lib/domain/child/schemas'
import type { Child } from '$lib/domain/child/entities/Child'

export class RegisterChild {
  constructor(private readonly children: IChildRepository) {}

  async execute(data: CreateChildInput): Promise<Child> {
    CreateChildInputSchema.parse(data)
    return this.children.create(data)
  }
}
```

- [ ] Step 4: Rodar → PASS

### 6.7 — AddMeasurement

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/application/child/AddMeasurement.test.ts
import { describe, it, expect, vi } from 'vitest'
import { AddMeasurement } from './AddMeasurement'
import type { IChildRepository } from '$lib/domain/child/repositories/IChildRepository'
import type { GrowthRecord } from '$lib/domain/child/entities/GrowthRecord'

describe('AddMeasurement', () => {
  const mockRecord: GrowthRecord = {
    id: 'rec-1',
    childId: 'child-1',
    recordedAt: new Date('2026-01-15T10:00:00Z'),
    weightG: 7800,
    heightCm: 68,
    clothingSize: 'M',
  }

  it('validates and adds measurement', async () => {
    const children: IChildRepository = {
      create: vi.fn(),
      findAll: vi.fn(),
      findById: vi.fn(),
      addMeasurement: vi.fn().mockResolvedValue(mockRecord),
    }

    const useCase = new AddMeasurement(children)
    const result = await useCase.execute('child-1', {
      weightG: 7800,
      heightCm: 68,
      clothingSize: 'M',
    })

    expect(children.addMeasurement).toHaveBeenCalledWith('child-1', {
      weightG: 7800,
      heightCm: 68,
      clothingSize: 'M',
    })
    expect(result.clothingSize).toBe('M')
  })

  it('throws ZodError for invalid clothingSize', async () => {
    const children: IChildRepository = {
      create: vi.fn(),
      findAll: vi.fn(),
      findById: vi.fn(),
      addMeasurement: vi.fn(),
    }

    const useCase = new AddMeasurement(children)
    await expect(
      // @ts-expect-error — testando validação runtime
      useCase.execute('child-1', { weightG: 7800, heightCm: 68, clothingSize: 'XL' }),
    ).rejects.toThrow()
    expect(children.addMeasurement).not.toHaveBeenCalled()
  })
})
```

- [ ] Step 2: Rodar → FAIL

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/application/child/AddMeasurement.ts
import type { IChildRepository, MeasurementInput } from '$lib/domain/child/repositories/IChildRepository'
import { MeasurementInputSchema } from '$lib/domain/child/schemas'
import type { GrowthRecord } from '$lib/domain/child/entities/GrowthRecord'

export class AddMeasurement {
  constructor(private readonly children: IChildRepository) {}

  async execute(childId: string, data: MeasurementInput): Promise<GrowthRecord> {
    MeasurementInputSchema.parse(data)
    return this.children.addMeasurement(childId, data)
  }
}
```

- [ ] Step 4: Rodar → PASS

### 6.8 — ComputeGrowthCurve (puro, sem repo)

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/application/child/ComputeGrowthCurve.test.ts
import { describe, it, expect } from 'vitest'
import { ComputeGrowthCurve } from './ComputeGrowthCurve'
import type { GrowthRecord } from '$lib/domain/child/entities/GrowthRecord'

describe('ComputeGrowthCurve', () => {
  const records: GrowthRecord[] = [
    {
      id: 'r-3',
      childId: 'c-1',
      recordedAt: new Date('2026-03-01'),
      weightG: 9000,
      heightCm: 74,
      clothingSize: 'G',
    },
    {
      id: 'r-1',
      childId: 'c-1',
      recordedAt: new Date('2026-01-01'),
      weightG: 6500,
      heightCm: 64,
      clothingSize: 'P',
    },
    {
      id: 'r-2',
      childId: 'c-1',
      recordedAt: new Date('2026-02-01'),
      weightG: 7800,
      heightCm: 68,
      clothingSize: 'M',
    },
  ]

  it('returns points ordered by date ascending', () => {
    const useCase = new ComputeGrowthCurve()
    const curve = useCase.execute(records)

    expect(curve).toHaveLength(3)
    expect(curve[0].clothingSize).toBe('P')
    expect(curve[1].clothingSize).toBe('M')
    expect(curve[2].clothingSize).toBe('G')
  })

  it('maps each record to { date, clothingSize }', () => {
    const useCase = new ComputeGrowthCurve()
    const curve = useCase.execute(records)

    expect(curve[0]).toEqual({
      date: new Date('2026-01-01'),
      clothingSize: 'P',
    })
  })

  it('returns empty array for empty input', () => {
    const useCase = new ComputeGrowthCurve()
    expect(useCase.execute([])).toEqual([])
  })

  it('handles single record', () => {
    const useCase = new ComputeGrowthCurve()
    const curve = useCase.execute([records[0]])
    expect(curve).toHaveLength(1)
  })
})
```

- [ ] Step 2: Rodar → FAIL

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/application/child/ComputeGrowthCurve.ts
import type { GrowthRecord } from '$lib/domain/child/entities/GrowthRecord'

export type GrowthCurvePoint = {
  date: Date
  clothingSize: string
}

export class ComputeGrowthCurve {
  execute(records: GrowthRecord[]): GrowthCurvePoint[] {
    return [...records]
      .sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime())
      .map((r) => ({
        date: r.recordedAt,
        clothingSize: r.clothingSize,
      }))
  }
}
```

- [ ] Step 4: Rodar → PASS

### 6.9 — SendChatMessage

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/application/chat/SendChatMessage.test.ts
import { describe, it, expect, vi } from 'vitest'
import { SendChatMessage } from './SendChatMessage'
import type { IChatRepository } from '$lib/domain/chat/repositories/IChatRepository'
import type { AgentResponse } from '$lib/domain/chat/value-objects/AgentResponse'

describe('SendChatMessage', () => {
  it('delegates to chat repository and yields responses', async () => {
    async function* mockStream(): AsyncIterable<AgentResponse> {
      yield { type: 'text', content: 'Encontrei estas peças:' }
      yield { type: 'component', component: 'Carousel', props: { items: [] } }
    }

    const chat: IChatRepository = {
      sendMessage: vi.fn().mockReturnValue(mockStream()),
    }

    const useCase = new SendChatMessage(chat)
    const stream = useCase.execute('u-1', 'child-1', 'Mostre macacões tamanho M')

    const collected: AgentResponse[] = []
    for await (const chunk of stream) {
      collected.push(chunk)
    }

    expect(chat.sendMessage).toHaveBeenCalledWith('u-1', 'child-1', 'Mostre macacões tamanho M')
    expect(collected).toHaveLength(2)
    expect(collected[0]).toEqual({ type: 'text', content: 'Encontrei estas peças:' })
    expect(collected[1].type).toBe('component')
  })
})
```

- [ ] Step 2: Rodar → FAIL

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/application/chat/SendChatMessage.ts
import type { IChatRepository } from '$lib/domain/chat/repositories/IChatRepository'
import type { AgentResponse } from '$lib/domain/chat/value-objects/AgentResponse'

export class SendChatMessage {
  constructor(private readonly chat: IChatRepository) {}

  execute(userId: string, childId: string, message: string): AsyncIterable<AgentResponse> {
    return this.chat.sendMessage(userId, childId, message)
  }
}
```

- [ ] Step 4: Rodar → PASS

### 6.10 — MarkNotificationAsRead

- [ ] Step 1: Escrever teste que falha

```ts
// apps/web/src/lib/application/notification/MarkNotificationAsRead.test.ts
import { describe, it, expect, vi } from 'vitest'
import { MarkNotificationAsRead } from './MarkNotificationAsRead'
import type { INotificationRepository } from '$lib/domain/notification/repositories/INotificationRepository'

describe('MarkNotificationAsRead', () => {
  it('calls notifications.markAsRead with the correct id', async () => {
    const notifications: INotificationRepository = {
      findAll: vi.fn(),
      markAsRead: vi.fn().mockResolvedValue(undefined),
      subscribe: vi.fn(),
    }

    const useCase = new MarkNotificationAsRead(notifications)
    await useCase.execute('notif-99')

    expect(notifications.markAsRead).toHaveBeenCalledWith('notif-99')
  })
})
```

- [ ] Step 2: Rodar → FAIL

- [ ] Step 3: Implementar

```ts
// apps/web/src/lib/application/notification/MarkNotificationAsRead.ts
import type { INotificationRepository } from '$lib/domain/notification/repositories/INotificationRepository'

export class MarkNotificationAsRead {
  constructor(private readonly notifications: INotificationRepository) {}

  async execute(id: string): Promise<void> {
    return this.notifications.markAsRead(id)
  }
}
```

- [ ] Step 4: Rodar → PASS

- [ ] Step 5: Rodar todos os testes de application

Comando: `yarn workspace @babyclothes/web test --run`

Resultado esperado: todos os testes passam.

- [ ] Step 6: Commit

```bash
git add apps/web/src/lib/application/
git commit -m "feat(web/application): add all use cases with vitest tests"
```

---

## Task 7: Infrastructure HTTP repositories

**Files:**
- Create: `apps/web/src/lib/infrastructure/http/HttpAuthRepository.ts`
- Create: `apps/web/src/lib/infrastructure/http/HttpItemRepository.ts`
- Create: `apps/web/src/lib/infrastructure/http/HttpCatalogRepository.ts`
- Create: `apps/web/src/lib/infrastructure/http/HttpChildRepository.ts`
- Create: `apps/web/src/lib/infrastructure/http/HttpNotificationRepository.ts`

> Nota: Estes repositórios usam `fetch` e `PUBLIC_API_URL` — única camada com efeitos colaterais de rede. Não possuem testes unitários (testados via integração/e2e no Plan 4b).

- [ ] Step 1: Criar `HttpAuthRepository.ts`

```ts
// apps/web/src/lib/infrastructure/http/HttpAuthRepository.ts
import { env } from '$env/dynamic/public'
import type { IAuthRepository } from '$lib/domain/auth/repositories/IAuthRepository'
import type { Session } from '$lib/domain/auth/entities/Session'

const JWT_KEY = 'babyclothes_token'

export class HttpAuthRepository implements IAuthRepository {
  private readonly baseUrl: string

  constructor() {
    this.baseUrl = env.PUBLIC_API_URL ?? ''
  }

  async loginWithGoogle(code: string): Promise<Session> {
    const res = await fetch(`${this.baseUrl}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error((err as { error?: string }).error ?? `Auth failed: ${res.status}`)
    }

    const { token, user } = await res.json() as {
      token: string
      user: { id: string; email: string; name: string; avatar_url: string }
    }

    localStorage.setItem(JWT_KEY, token)

    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatar_url,
    }
  }

  async logout(): Promise<void> {
    localStorage.removeItem(JWT_KEY)
  }

  async getSession(): Promise<Session | null> {
    const token = localStorage.getItem(JWT_KEY)
    if (!token) return null

    const res = await fetch(`${this.baseUrl}/auth/session`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!res.ok) {
      localStorage.removeItem(JWT_KEY)
      return null
    }

    const { user } = await res.json() as {
      user: { id: string; email: string; name: string; avatar_url: string }
    }

    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      avatarUrl: user.avatar_url,
    }
  }

  private getToken(): string | null {
    return localStorage.getItem(JWT_KEY)
  }
}

// Helper exportado para uso nos outros repositórios
export function getAuthToken(): string | null {
  if (typeof localStorage === 'undefined') return null
  return localStorage.getItem(JWT_KEY)
}
```

- [ ] Step 2: Criar `HttpItemRepository.ts`

```ts
// apps/web/src/lib/infrastructure/http/HttpItemRepository.ts
import { env } from '$env/dynamic/public'
import type { IItemRepository, CreateItemInput } from '$lib/domain/item/repositories/IItemRepository'
import type { Item } from '$lib/domain/item/entities/Item'
import { getAuthToken } from './HttpAuthRepository'

export class HttpItemRepository implements IItemRepository {
  private readonly baseUrl: string

  constructor() {
    this.baseUrl = env.PUBLIC_API_URL ?? ''
  }

  private authHeaders(): Record<string, string> {
    const token = getAuthToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async create(data: CreateItemInput): Promise<Item> {
    const form = new FormData()
    form.append('title', data.title)
    form.append('description', data.description ?? '')
    form.append('category', data.category)
    form.append('gender', data.gender)
    form.append('clothing_size', data.clothingSize)
    form.append('condition', data.condition)
    form.append('price_cents', String(data.priceCents))
    for (const photo of data.photos) {
      form.append('photos[]', photo)
    }

    const res = await fetch(`${this.baseUrl}/items`, {
      method: 'POST',
      headers: this.authHeaders(),
      body: form,
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error((err as { error?: string }).error ?? `Create item failed: ${res.status}`)
    }

    const { item } = await res.json() as { item: ApiItemDTO }
    return mapItem(item)
  }

  async findById(id: string): Promise<Item> {
    const res = await fetch(`${this.baseUrl}/items/${id}`, {
      headers: this.authHeaders(),
    })

    if (!res.ok) {
      throw new Error(`Item ${id} not found: ${res.status}`)
    }

    const { item } = await res.json() as { item: ApiItemDTO }
    return mapItem(item)
  }

  async delete(id: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}/items/${id}`, {
      method: 'DELETE',
      headers: this.authHeaders(),
    })

    if (!res.ok) {
      throw new Error(`Delete item ${id} failed: ${res.status}`)
    }
  }
}

type ApiItemDTO = {
  id: string
  seller_id: string
  title: string
  description: string
  category: string
  gender: 'male' | 'female' | 'unisex'
  clothing_size: string
  condition: 'new' | 'like_new' | 'used'
  price_cents: number
  status: 'active' | 'sold' | 'paused'
  photo_urls: string[]
}

function mapItem(dto: ApiItemDTO): Item {
  return {
    id: dto.id,
    sellerId: dto.seller_id,
    title: dto.title,
    description: dto.description,
    category: dto.category,
    gender: dto.gender,
    clothingSize: dto.clothing_size,
    condition: dto.condition,
    priceCents: dto.price_cents,
    status: dto.status,
    photoUrls: dto.photo_urls,
  }
}
```

- [ ] Step 3: Criar `HttpCatalogRepository.ts`

```ts
// apps/web/src/lib/infrastructure/http/HttpCatalogRepository.ts
import { env } from '$env/dynamic/public'
import type { ICatalogRepository } from '$lib/domain/catalog/repositories/ICatalogRepository'
import type { Filter } from '$lib/domain/catalog/value-objects/Filter'
import type { Item } from '$lib/domain/item/entities/Item'
import { getAuthToken } from './HttpAuthRepository'

export class HttpCatalogRepository implements ICatalogRepository {
  private readonly baseUrl: string

  constructor() {
    this.baseUrl = env.PUBLIC_API_URL ?? ''
  }

  async fetch(filter: Filter): Promise<Item[]> {
    const params = new URLSearchParams()
    if (filter.size) params.set('size', filter.size)
    if (filter.category) params.set('category', filter.category)
    if (filter.gender) params.set('gender', filter.gender)
    if (filter.condition) params.set('condition', filter.condition)

    const token = getAuthToken()
    const headers: Record<string, string> = token
      ? { Authorization: `Bearer ${token}` }
      : {}

    const res = await fetch(`${this.baseUrl}/catalog?${params.toString()}`, { headers })

    if (!res.ok) {
      throw new Error(`Catalog fetch failed: ${res.status}`)
    }

    const { items } = await res.json() as { items: ApiItemDTO[]; total: number }
    return items.map(mapItem)
  }
}

type ApiItemDTO = {
  id: string
  seller_id: string
  title: string
  description: string
  category: string
  gender: 'male' | 'female' | 'unisex'
  clothing_size: string
  condition: 'new' | 'like_new' | 'used'
  price_cents: number
  status: 'active' | 'sold' | 'paused'
  photo_urls: string[]
}

function mapItem(dto: ApiItemDTO): Item {
  return {
    id: dto.id,
    sellerId: dto.seller_id,
    title: dto.title,
    description: dto.description,
    category: dto.category,
    gender: dto.gender,
    clothingSize: dto.clothing_size,
    condition: dto.condition,
    priceCents: dto.price_cents,
    status: dto.status,
    photoUrls: dto.photo_urls,
  }
}
```

- [ ] Step 4: Criar `HttpChildRepository.ts`

```ts
// apps/web/src/lib/infrastructure/http/HttpChildRepository.ts
import { env } from '$env/dynamic/public'
import type {
  IChildRepository,
  CreateChildInput,
  MeasurementInput,
} from '$lib/domain/child/repositories/IChildRepository'
import type { Child } from '$lib/domain/child/entities/Child'
import type { GrowthRecord } from '$lib/domain/child/entities/GrowthRecord'
import { getAuthToken } from './HttpAuthRepository'

export class HttpChildRepository implements IChildRepository {
  private readonly baseUrl: string

  constructor() {
    this.baseUrl = env.PUBLIC_API_URL ?? ''
  }

  private authHeaders(): Record<string, string> {
    const token = getAuthToken()
    return token
      ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      : { 'Content-Type': 'application/json' }
  }

  async create(data: CreateChildInput): Promise<Child> {
    const res = await fetch(`${this.baseUrl}/children`, {
      method: 'POST',
      headers: this.authHeaders(),
      body: JSON.stringify({
        name: data.name,
        birth_date: data.birthDate,
        birth_weight_g: data.birthWeightG,
        birth_height_cm: data.birthHeightCm,
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error((err as { error?: string }).error ?? `Create child failed: ${res.status}`)
    }

    const { child } = await res.json() as { child: ApiChildDTO }
    return mapChild(child)
  }

  async findAll(): Promise<Child[]> {
    const res = await fetch(`${this.baseUrl}/children`, {
      headers: this.authHeaders(),
    })

    if (!res.ok) {
      throw new Error(`Fetch children failed: ${res.status}`)
    }

    const { children } = await res.json() as { children: ApiChildDTO[] }
    return children.map(mapChild)
  }

  async findById(id: string): Promise<Child> {
    const res = await fetch(`${this.baseUrl}/children/${id}`, {
      headers: this.authHeaders(),
    })

    if (!res.ok) {
      throw new Error(`Child ${id} not found: ${res.status}`)
    }

    const { child } = await res.json() as { child: ApiChildDTO }
    return mapChild(child)
  }

  async addMeasurement(childId: string, data: MeasurementInput): Promise<GrowthRecord> {
    const res = await fetch(`${this.baseUrl}/children/${childId}/measurements`, {
      method: 'POST',
      headers: this.authHeaders(),
      body: JSON.stringify({
        weight_g: data.weightG,
        height_cm: data.heightCm,
        clothing_size: data.clothingSize,
        recorded_at: data.recordedAt,
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error((err as { error?: string }).error ?? `Add measurement failed: ${res.status}`)
    }

    const { measurement } = await res.json() as { measurement: ApiMeasurementDTO }
    return mapMeasurement(measurement)
  }
}

type ApiChildDTO = {
  id: string
  user_id: string
  name: string
  birth_date: string
  birth_weight_g: number
  birth_height_cm: number
}

type ApiMeasurementDTO = {
  id: string
  child_id: string
  recorded_at: string
  weight_g: number
  height_cm: number
  clothing_size: string
}

function mapChild(dto: ApiChildDTO): Child {
  return {
    id: dto.id,
    userId: dto.user_id,
    name: dto.name,
    birthDate: new Date(dto.birth_date),
    birthWeightG: dto.birth_weight_g,
    birthHeightCm: dto.birth_height_cm,
  }
}

function mapMeasurement(dto: ApiMeasurementDTO): GrowthRecord {
  return {
    id: dto.id,
    childId: dto.child_id,
    recordedAt: new Date(dto.recorded_at),
    weightG: dto.weight_g,
    heightCm: dto.height_cm,
    clothingSize: dto.clothing_size,
  }
}
```

- [ ] Step 5: Criar `HttpNotificationRepository.ts`

```ts
// apps/web/src/lib/infrastructure/http/HttpNotificationRepository.ts
import { env } from '$env/dynamic/public'
import type { INotificationRepository } from '$lib/domain/notification/repositories/INotificationRepository'
import type { Notification } from '$lib/domain/notification/entities/Notification'
import { createNotification } from '$lib/domain/notification/entities/Notification'
import { getAuthToken } from './HttpAuthRepository'

export class HttpNotificationRepository implements INotificationRepository {
  private readonly baseUrl: string

  constructor() {
    this.baseUrl = env.PUBLIC_API_URL ?? ''
  }

  private authHeaders(): Record<string, string> {
    const token = getAuthToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async findAll(): Promise<Notification[]> {
    const res = await fetch(`${this.baseUrl}/notifications`, {
      headers: this.authHeaders(),
    })

    if (!res.ok) {
      throw new Error(`Fetch notifications failed: ${res.status}`)
    }

    const { notifications } = await res.json() as { notifications: ApiNotificationDTO[] }
    return notifications.map(mapNotification)
  }

  async markAsRead(id: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}/notifications/${id}/read`, {
      method: 'PATCH',
      headers: this.authHeaders(),
    })

    if (!res.ok) {
      throw new Error(`Mark notification read failed: ${res.status}`)
    }
  }

  // subscribe() é implementado pelo SseNotificationRepository — este método
  // nunca deveria ser chamado diretamente nesta classe.
  async *subscribe(): AsyncIterable<Notification> {
    throw new Error(
      'HttpNotificationRepository does not support subscribe(). Use SseNotificationRepository.',
    )
  }
}

type ApiNotificationDTO = {
  id: string
  user_id: string
  type: 'growth_prediction' | 'new_match' | 'system'
  title: string
  body: string
  metadata?: Record<string, unknown>
  read_at?: string
}

function mapNotification(dto: ApiNotificationDTO): Notification {
  return createNotification({
    id: dto.id,
    userId: dto.user_id,
    type: dto.type,
    title: dto.title,
    body: dto.body,
    metadata: dto.metadata,
    readAt: dto.read_at ? new Date(dto.read_at) : undefined,
  })
}
```

- [ ] Step 6: Commit

```bash
git add apps/web/src/lib/infrastructure/http/
git commit -m "feat(web/infra): add HTTP repository implementations"
```

---

## Task 8: Infrastructure SSE repositories

**Files:**
- Create: `apps/web/src/lib/infrastructure/sse/SseChatRepository.ts`
- Create: `apps/web/src/lib/infrastructure/sse/SseNotificationRepository.ts`

### 8.1 — SseChatRepository

- [ ] Step 1: Criar `SseChatRepository.ts`

```ts
// apps/web/src/lib/infrastructure/sse/SseChatRepository.ts
import { env } from '$env/dynamic/public'
import type { IChatRepository } from '$lib/domain/chat/repositories/IChatRepository'
import type { AgentResponse } from '$lib/domain/chat/value-objects/AgentResponse'
import { getAuthToken } from '$lib/infrastructure/http/HttpAuthRepository'

export class SseChatRepository implements IChatRepository {
  private readonly baseUrl: string

  constructor() {
    this.baseUrl = env.PUBLIC_API_URL ?? ''
  }

  async *sendMessage(
    userId: string,
    childId: string,
    message: string,
  ): AsyncIterable<AgentResponse> {
    const token = getAuthToken()

    const res = await fetch(`${this.baseUrl}/agent/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ user_id: userId, child_id: childId, message }),
    })

    if (!res.ok) {
      throw new Error(`Chat request failed: ${res.status}`)
    }

    if (!res.body) {
      throw new Error('Response body is null — SSE stream unavailable')
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })

        // Processar linhas completas do SSE (formato: "data: {json}\n\n")
        const lines = buffer.split('\n')
        // Manter a última linha incompleta no buffer
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed.startsWith('data:')) continue

          const jsonStr = trimmed.slice('data:'.length).trim()
          if (!jsonStr) continue

          let parsed: unknown
          try {
            parsed = JSON.parse(jsonStr)
          } catch {
            // linha malformada — ignorar
            continue
          }

          const chunk = parsed as { type: string; content?: string; component?: string; props?: Record<string, unknown> }

          // O stream encerra por EOF — não há chunk 'done'
          if (chunk.type === 'text' && typeof chunk.content === 'string') {
            yield { type: 'text', content: chunk.content }
          } else if (
            chunk.type === 'component' &&
            typeof chunk.component === 'string' &&
            chunk.props !== undefined
          ) {
            yield { type: 'component', component: chunk.component, props: chunk.props }
          }
        }
      }
    } finally {
      reader.releaseLock()
    }
  }
}
```

### 8.2 — SseNotificationRepository

- [ ] Step 2: Criar `SseNotificationRepository.ts`

```ts
// apps/web/src/lib/infrastructure/sse/SseNotificationRepository.ts
import { env } from '$env/dynamic/public'
import type { INotificationRepository } from '$lib/domain/notification/repositories/INotificationRepository'
import type { Notification } from '$lib/domain/notification/entities/Notification'
import { createNotification } from '$lib/domain/notification/entities/Notification'
import { HttpNotificationRepository } from '$lib/infrastructure/http/HttpNotificationRepository'
import { getAuthToken } from '$lib/infrastructure/http/HttpAuthRepository'

export class SseNotificationRepository implements INotificationRepository {
  private readonly baseUrl: string
  private readonly http: HttpNotificationRepository

  constructor() {
    this.baseUrl = env.PUBLIC_API_URL ?? ''
    this.http = new HttpNotificationRepository()
  }

  // Delega ao HttpNotificationRepository
  findAll(): Promise<Notification[]> {
    return this.http.findAll()
  }

  // Delega ao HttpNotificationRepository
  markAsRead(id: string): Promise<void> {
    return this.http.markAsRead(id)
  }

  /**
   * Abre uma conexão SSE via EventSource e emite Notification via async generator.
   *
   * O EventSource não suporta headers — o JWT é enviado via query string,
   * conforme endpoint GET /sse/notifications?token=<jwt>.
   */
  async *subscribe(): AsyncIterable<Notification> {
    const token = getAuthToken()
    if (!token) {
      throw new Error('Cannot subscribe to notifications: user is not authenticated')
    }

    const url = `${this.baseUrl}/sse/notifications?token=${encodeURIComponent(token)}`
    const es = new EventSource(url)

    try {
      yield* listenEventSource(es)
    } finally {
      es.close()
    }
  }
}

/**
 * Converte um EventSource em AsyncIterable<Notification>.
 * Encerra quando a conexão é fechada ou ocorre erro.
 */
async function* listenEventSource(es: EventSource): AsyncIterable<Notification> {
  type Resolve = (value: IteratorResult<Notification>) => void

  let resolve: Resolve | null = null
  const queue: Notification[] = []
  let error: Error | null = null
  let closed = false

  function enqueue(notification: Notification) {
    if (resolve) {
      const r = resolve
      resolve = null
      r({ value: notification, done: false })
    } else {
      queue.push(notification)
    }
  }

  es.addEventListener('message', (event: MessageEvent) => {
    try {
      const dto = JSON.parse(event.data as string) as ApiNotificationDTO
      enqueue(mapNotification(dto))
    } catch {
      // ignorar mensagens malformadas
    }
  })

  es.addEventListener('error', () => {
    error = new Error('SSE connection error')
    closed = true
    if (resolve) {
      resolve({ value: undefined as unknown as Notification, done: true })
    }
  })

  while (!closed) {
    if (queue.length > 0) {
      yield queue.shift()!
      continue
    }

    if (error) throw error

    yield await new Promise<Notification>((res) => {
      resolve = (result) => {
        if (result.done) {
          // encerrar o generator
          closed = true
          res(undefined as unknown as Notification)
        } else {
          res(result.value)
        }
      }
    })

    if (closed) break
  }
}

type ApiNotificationDTO = {
  id: string
  user_id: string
  type: 'growth_prediction' | 'new_match' | 'system'
  title: string
  body: string
  metadata?: Record<string, unknown>
  read_at?: string
}

function mapNotification(dto: ApiNotificationDTO): Notification {
  return createNotification({
    id: dto.id,
    userId: dto.user_id,
    type: dto.type,
    title: dto.title,
    body: dto.body,
    metadata: dto.metadata,
    readAt: dto.read_at ? new Date(dto.read_at) : undefined,
  })
}
```

- [ ] Step 3: Rodar todos os testes para confirmar que nada foi quebrado

Comando: `yarn workspace @babyclothes/web test --run`

Resultado esperado: todos os testes passam (infraestrutura não tem testes unitários — testada no Plan 4b).

- [ ] Step 4: Commit

```bash
git add apps/web/src/lib/infrastructure/
git commit -m "feat(web/infra): add SSE repositories for chat streaming and notifications"
```

---

## Checklist de Cobertura do Escopo 4a

- [x] Task 1 — vitest + jsdom configurado, `yarn workspace @babyclothes/web test --run` funciona
- [x] Task 2 — Value Objects: `ClothingSize` (com testes), `Condition` (com testes), `Filter` (tipo puro), `AgentResponse` (tipo puro)
- [x] Task 3 — Entidades: `Session`, `Child`, `GrowthRecord`, `Item`, `Message` (com testes), `Notification` (com testes + `isRead()`)
- [x] Task 4 — Interfaces de repositório: `IAuthRepository`, `IItemRepository`, `ICatalogRepository`, `IChildRepository`, `IChatRepository`, `INotificationRepository`
- [x] Task 5 — Schemas Zod: `CreateItemInputSchema`, `CreateChildInputSchema`, `MeasurementInputSchema` (com testes)
- [x] Task 6 — Use Cases (10 ao total, todos com testes via `vi.fn()`): `LoginWithGoogle`, `Logout`, `FetchCatalog`, `CreateItem`, `FetchItem`, `RegisterChild`, `AddMeasurement`, `ComputeGrowthCurve`, `SendChatMessage`, `MarkNotificationAsRead`
- [x] Task 7 — HTTP Repositories: `HttpAuthRepository`, `HttpItemRepository`, `HttpCatalogRepository`, `HttpChildRepository`, `HttpNotificationRepository`
- [x] Task 8 — SSE Repositories: `SseChatRepository` (POST + ReadableStream + TextDecoder), `SseNotificationRepository` (EventSource + async generator + delegação ao HTTP)

### Invariantes do Plan 4a

- **Domain layer:** zero imports de `$app`, `$env`, `svelte`, `@sveltejs/*` ou qualquer framework
- **Application layer:** zero imports de infraestrutura — recebe repos por parâmetro de construtor
- **Infrastructure layer:** única com `fetch`, `EventSource`, `localStorage`, `$env/dynamic/public`
- **Todos os use cases:** testados com `vi.fn()` — nenhum teste faz chamada de rede real
- **Zod:** usado apenas para inputs de criação — nunca para mapeamento de resposta da API
